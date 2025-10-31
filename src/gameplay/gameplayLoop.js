import { loadCityDataset } from './cityDataset.js';
import { haversineDistanceKm, vector3ToLatLon, latLonToVector3 } from '../utils/geo.js';
import { ParachuteDrop } from '../effects/parachuteDrop.js';
import { CityMarker } from '../effects/cityMarker.js';

const DROP_COOLDOWN = 1.5; // seconds between drops to avoid accidental repeats
const POOL_REFRESH_THRESHOLD = 0.25; // reshuffle pool when only 25% remain
const GLOBE_RADIUS = 18;

export class GameplayLoop {
    constructor({ player, input, scene }) {
        this.player = player;
        this.input = input;
        this.scene = scene;

        this.cities = [];
        this.cityPool = [];
        this.poolIndex = 0;

        this.activeTargets = [null, null, null];
        this.selectedIndex = 0;

        this.deliveries = 0;
        this.totalDistanceKm = 0;
        this.bestDistanceKm = null;

        this.dropCooldown = 0;
        this.isReady = false;

        this.activeDrops = [];
        this.cityMarkers = [];

        this.ui = createHud();
        this._pendingLoad = this.initialize();
    }

    async initialize() {
        try {
            this.ui.setStatus('Loading city dataset...');
            this.cities = await loadCityDataset();
            this.resetCityPool();
            this.activeTargets = [this.nextCity(), this.nextCity(), this.nextCity()];
            this.selectedIndex = 0;
            this.isReady = true;
            this.ui.setCities(this.activeTargets, this.selectedIndex, (index) => this.handleCitySelection(index));
            this.ui.setStatus('Press Space to drop a parcel. Pick a city first!');
            this.ui.setScore({ deliveries: this.deliveries, averageDistanceKm: null, bestDistanceKm: null });
        } catch (error) {
            console.error(error);
            this.ui.setStatus('Failed to load city dataset. Check your connection.');
        }
    }

    resetCityPool() {
        this.cityPool = [...this.cities];
        shuffleArray(this.cityPool);
        this.poolIndex = 0;
    }

    nextCity() {
        if (this.cityPool.length === 0) {
            return null;
        }
        if (this.poolIndex >= this.cityPool.length) {
            this.resetCityPool();
        }
        const city = this.cityPool[this.poolIndex];
        this.poolIndex += 1;

        const remainingRatio = 1 - this.poolIndex / this.cityPool.length;
        if (remainingRatio < POOL_REFRESH_THRESHOLD) {
            this.resetCityPool();
        }

        return city;
    }

    handleCitySelection(index) {
        if (!this.isReady || !this.activeTargets[index]) {
            return;
        }
        this.selectedIndex = index;
        this.ui.highlightActiveCity(index);
    }

    update(delta) {
        this.updateDrops(delta);
        this.updateMarkers(delta);

        if (this.dropCooldown > 0) {
            this.dropCooldown = Math.max(0, this.dropCooldown - delta);
        }

        if (!this.isReady) {
            return;
        }

        if (this.dropCooldown === 0 && this.input.consumeDropCommand()) {
            this.handleDrop();
        }
    }

    handleDrop() {
        const targetCity = this.activeTargets[this.selectedIndex];
        if (!targetCity) {
            this.ui.flashMessage('No delivery target selected.');
            return;
        }

        const dropCoordinates = vector3ToLatLon(this.player.position);
        const distanceKm = haversineDistanceKm(dropCoordinates, {
            latitude: targetCity.latitude,
            longitude: targetCity.longitude,
        });

        this.spawnParachuteDrop();
        this.spawnCityMarker(targetCity);

        this.deliveries += 1;
        this.totalDistanceKm += distanceKm;
        this.bestDistanceKm = this.bestDistanceKm === null ? distanceKm : Math.min(this.bestDistanceKm, distanceKm);

        const averageDistanceKm = this.totalDistanceKm / this.deliveries;

        this.ui.showDeliveryResult({
            city: targetCity,
            distanceKm,
            dropCoordinates,
        });

        this.ui.setScore({
            deliveries: this.deliveries,
            averageDistanceKm,
            bestDistanceKm: this.bestDistanceKm,
        });

        this.activeTargets[this.selectedIndex] = this.nextCity();
        this.ui.setCities(this.activeTargets, this.selectedIndex, (index) => this.handleCitySelection(index));
        this.dropCooldown = DROP_COOLDOWN;
    }

    spawnParachuteDrop() {
        const drop = new ParachuteDrop({
            scene: this.scene,
            startPosition: this.player.position.clone(),
            globeRadius: GLOBE_RADIUS,
        });
        this.activeDrops.push(drop);
    }

    spawnCityMarker(city) {
        const surfacePosition = latLonToVector3(city.latitude, city.longitude).multiplyScalar(GLOBE_RADIUS + 0.5);
        const marker = new CityMarker({
            scene: this.scene,
            position: surfacePosition,
        });
        this.cityMarkers.push(marker);
    }

    updateDrops(delta) {
        for (let i = this.activeDrops.length - 1; i >= 0; i -= 1) {
            const drop = this.activeDrops[i];
            if (!drop.update(delta)) {
                drop.dispose();
                this.activeDrops.splice(i, 1);
            }
        }
    }

    updateMarkers(delta) {
        for (let i = this.cityMarkers.length - 1; i >= 0; i -= 1) {
            const marker = this.cityMarkers[i];
            if (!marker.update(delta)) {
                marker.dispose();
                this.cityMarkers.splice(i, 1);
            }
        }
    }

    dispose() {
        this.activeDrops.forEach((drop) => drop.dispose());
        this.cityMarkers.forEach((marker) => marker.dispose());
        this.activeDrops.length = 0;
        this.cityMarkers.length = 0;
        this.ui.dispose();
    }
}

function createHud() {
    const root = document.createElement('div');
    root.className = 'hud-root';

    const cityBar = document.createElement('div');
    cityBar.className = 'hud-city-bar';
    root.appendChild(cityBar);

    const status = document.createElement('div');
    status.className = 'hud-status';
    root.appendChild(status);

    const scoreboard = document.createElement('div');
    scoreboard.className = 'hud-scoreboard';
    scoreboard.innerHTML = `
    <div class="hud-metric" data-metric="deliveries"><span class="hud-metric__label">Deliveries</span><span class="hud-metric__value">0</span></div>
    <div class="hud-metric" data-metric="average"><span class="hud-metric__label">Avg miss</span><span class="hud-metric__value">—</span></div>
    <div class="hud-metric" data-metric="best"><span class="hud-metric__label">Best</span><span class="hud-metric__value">—</span></div>
  `;
    root.appendChild(scoreboard);

    const resultPanel = document.createElement('div');
    resultPanel.className = 'hud-result hidden';
    root.appendChild(resultPanel);

    document.body.appendChild(root);

    let cityButtons = [];

    return {
        setStatus(text) {
            status.textContent = text;
        },
        setCities(cities, activeIndex, onSelect) {
            cityBar.innerHTML = '';
            cityButtons = cities.map((city, index) => {
                const button = document.createElement('button');
                button.className = 'city-option';
                button.type = 'button';
                button.disabled = !city;
                button.textContent = city ? `${city.displayName}, ${city.country}` : 'Loading…';
                if (index === activeIndex) {
                    button.classList.add('is-active');
                }
                button.addEventListener('click', () => {
                    onSelect(index);
                });
                cityBar.appendChild(button);
                return button;
            });
        },
        highlightActiveCity(index) {
            cityButtons.forEach((button, idx) => {
                if (!button) {
                    return;
                }
                button.classList.toggle('is-active', idx === index);
            });
        },
        flashMessage(text) {
            status.textContent = text;
            status.classList.add('flash');
            window.setTimeout(() => {
                status.classList.remove('flash');
            }, 400);
        },
        showDeliveryResult({ city, distanceKm }) {
            resultPanel.classList.remove('hidden');
            const roundedDistance = distanceKm < 1 ? Math.round(distanceKm * 1000) / 1000 : Math.round(distanceKm);
            const unit = distanceKm < 1 ? 'km' : 'km';
            let verdict = 'Keep exploring!';
            if (distanceKm < 25) {
                verdict = 'Incredible drop!';
            } else if (distanceKm < 100) {
                verdict = 'Great guess!';
            } else if (distanceKm < 250) {
                verdict = 'Nice delivery!';
            } else if (distanceKm < 750) {
                verdict = "That's decent!";
            }

            resultPanel.innerHTML = `
        <div class="hud-result__title">${city.displayName}, ${city.country}</div>
        <div class="hud-result__distance">${roundedDistance.toLocaleString()} ${unit} off</div>
        <div class="hud-result__verdict">${verdict}</div>
      `;
        },
        setScore({ deliveries, averageDistanceKm, bestDistanceKm }) {
            const deliveriesNode = scoreboard.querySelector('[data-metric="deliveries"] .hud-metric__value');
            const averageNode = scoreboard.querySelector('[data-metric="average"] .hud-metric__value');
            const bestNode = scoreboard.querySelector('[data-metric="best"] .hud-metric__value');

            deliveriesNode.textContent = deliveries.toString();
            averageNode.textContent = formatDistance(averageDistanceKm);
            bestNode.textContent = formatDistance(bestDistanceKm);
        },
        dispose() {
            root.remove();
            cityButtons = [];
        },
    };
}

function formatDistance(value) {
    if (value === null || Number.isNaN(value)) {
        return '—';
    }
    const rounded = value < 1 ? (value * 1000).toFixed(1) + ' m' : Math.round(value).toLocaleString() + ' km';
    return rounded;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}
