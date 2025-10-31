const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const THROTTLE_UP_KEYS = new Set(['ArrowUp', 'KeyW']);
const THROTTLE_DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
const DROP_KEYS = new Set(['Space', 'KeyF']);

/**
 * Tracks keyboard state for yaw (turn) and throttle inputs.
 */
export class TurnInput {
  constructor() {
    this._turnLeft = false;
    this._turnRight = false;
    this._throttleUp = false;
    this._throttleDown = false;
    this._dropRequested = false;

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);

    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
  }

  _handleKeyDown(event) {
    if (event.repeat) {
      return;
    }
    if (LEFT_KEYS.has(event.code)) {
      this._turnLeft = true;
    } else if (RIGHT_KEYS.has(event.code)) {
      this._turnRight = true;
    } else if (THROTTLE_UP_KEYS.has(event.code)) {
      this._throttleUp = true;
    } else if (THROTTLE_DOWN_KEYS.has(event.code)) {
      this._throttleDown = true;
    } else if (DROP_KEYS.has(event.code)) {
      this._dropRequested = true;
      event.preventDefault();
    }
  }

  _handleKeyUp(event) {
    if (LEFT_KEYS.has(event.code)) {
      this._turnLeft = false;
    } else if (RIGHT_KEYS.has(event.code)) {
      this._turnRight = false;
    } else if (THROTTLE_UP_KEYS.has(event.code)) {
      this._throttleUp = false;
    } else if (THROTTLE_DOWN_KEYS.has(event.code)) {
      this._throttleDown = false;
    } else if (DROP_KEYS.has(event.code)) {
      this._dropRequested = false;
    }
  }

  /**
   * Returns a value in [-1, 1] representing the desired yaw direction.
   * Positive = turn right, Negative = turn left
   */
  getYawAxis() {
    const left = this._turnLeft ? 1 : 0; // Inverted: left key = positive rotation
    const right = this._turnRight ? -1 : 0; // Inverted: right key = negative rotation
    return left + right;
  }

  /**
   * Returns a value in [-1, 1] representing the desired throttle.
   * Positive = accelerate, Negative = decelerate
   */
  getThrottleAxis() {
    const up = this._throttleUp ? 1 : 0;
    const down = this._throttleDown ? -1 : 0;
    return up + down;
  }

  consumeDropCommand() {
    if (this._dropRequested) {
      this._dropRequested = false;
      return true;
    }
    return false;
  }

  dispose() {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
  }
}
