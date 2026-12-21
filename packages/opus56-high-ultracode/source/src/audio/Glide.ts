/**
 * Steers an AudioParam from the frame loop. Values are smoothed on the audio thread, and nothing is sent
 * while the target stays put, so a steady run does not pile up automation events.
 */
export class Glide {
  private target = Number.NaN;
  private readonly param: AudioParam;
  private readonly context: BaseAudioContext;
  private readonly timeConstant: number;

  constructor(param: AudioParam, context: BaseAudioContext, timeConstant: number) {
    this.param = param;
    this.context = context;
    this.timeConstant = timeConstant;
  }

  to(value: number, timeConstant = this.timeConstant): void {
    const change = Math.abs(value - this.target);
    if (change === 0 || (value !== 0 && change < Math.abs(this.target) * 0.015)) return;
    this.target = value;
    this.param.setTargetAtTime(value, this.context.currentTime, timeConstant);
  }
}
