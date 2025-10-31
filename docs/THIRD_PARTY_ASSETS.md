# Third-Party Assets

This project uses assets from external sources. Below is the attribution and licensing information.

---

## Geographical Adventures by Sebastian Lague

**Repository:** [SebLague/Geographical-Adventures](https://github.com/SebLague/Geographical-Adventures)  
**License:** MIT License  
**Copyright:** © 2024 Sebastian Lague

### Assets Used

1. **Earth Color Texture**
   - **File:** `Assets/Graphics/Placeholder Earth/Placeholder Earth.jpg`
   - **Local Path:** `public/assets/textures/geoadv/earth-color-seblague.jpg`
   - **Usage:** High-resolution Earth surface color map (11.49MB, higher quality than original 2.45MB texture)

2. **Height Map (Topography/Bathymetry)**
   - **File:** `Assets/Data/Height/Topo Custom3 16x8.png` (16384x8192)
   - **Local Path:** `public/assets/textures/geoadv/height-topo-16x8.png`
   - **Original Source:** [NASA Visible Earth - Topography](https://visibleearth.nasa.gov/images/73934/topography)
   - **Modifications:** Edited by Sebastian Lague to reduce the height of some small islands for better game-scale visualization
   - **Usage:** Used as displacement map for realistic Earth terrain relief

3. **Ocean Bathymetry Map**
   - **File:** `Assets/Data/Ocean/BathyProcessed.png`
   - **Local Path:** `public/assets/textures/geoadv/ocean-bathy.png`
   - **Usage:** Ocean depth visualization (available for future water shader)

4. **Shallow Water Mask**
   - **File:** `Assets/Data/Ocean/Shallow nonlinear (400) blur.png`
   - **Local Path:** `public/assets/textures/geoadv/shallow-water.png`
   - **Usage:** Shallow coastal water styling and shore gradients

5. **City Lights Map**
   - **File:** `Assets/Data/City Lights/Light map.png`
   - **Local Path:** `public/assets/textures/geoadv/city-lights.png`
   - **Usage:** Night-side Earth emissive lighting (city illumination)

6. **Water Normal Map**
   - **File:** `Assets/Graphics/Water/water-normal.png`
   - **Local Path:** `public/assets/textures/geoadv/water-normal.png`
   - **Usage:** Ocean surface normal mapping for water reflections/waves

### License Text

```
MIT License

Copyright (c) 2024 Sebastian Lague

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Attribution Requirements

- Credit **Sebastian Lague** for the edited height map
- Credit **NASA/Visible Earth** for the original topography data
- Include the MIT License notice when distributing

---

## NASA Visible Earth

**Source:** [NASA Visible Earth - Topography](https://visibleearth.nasa.gov/images/73934/topography)  
**License:** Public Domain (NASA policy)

NASA imagery is generally not copyrighted and may be used for educational or informational purposes without explicit permission.

---

_Last Updated: October 31, 2025_