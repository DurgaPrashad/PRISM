# Experiments

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

All numbers are produced by `scripts/run_experiments.py`, `scripts/symbolic_benchmark.py` and `scripts/efficiency.py`. Raw outputs are in `results/`.

## Protocol
- Data: 87 recordings of five recipes, {{Frames}} frames at 0.5 Hz.
- Correct videos: 39, in five folds stratified by recipe. Per fold: three folds train, one calibrates, one tests.
- Error videos: 48, split once with seed 0 into 15 development and 33 test videos.
- Decoder costs and score weights are selected on calibration and development videos. The alarm limit uses calibration videos only. Test videos are used once.
- Training length, dropout and input variants were compared on development videos with `scripts/tune_dev.py`.

## Error detection, step boundaries known
{{T_DET}}

{{Base}}% of test steps contain an error.

## Alarm limits
{{T_CONF}}

## Step recognition
The first five rows use EgoVLP features (TimeSformer-B), the last five DINOv2 ViT-S/14 features.

{{T_TAS}}

## Unseen recipe
A recipe is left out of training. Its steps are then described only by the mean embedding of a few correct videos. Frame accuracy: raw ViT features {{LoroRaw}}%, PRISM embedding {{LoroZ}}%, with graph decoding {{LoroG}}%, majority class {{LoroMaj}}%.

## Fully automatic
Frame-level AUROC {{EAUC}}%, AUPRC {{EAP}}% at a base rate of {{EBase}}%. Omitted steps: F1 {{OmF}}%. Order events: F1 {{OrF}}%.

## Not done
- Assembly101-O, Epic-tent-O and EgoPER were not run. Their features need Google Drive or a request to the authors. No numbers are claimed for them.
- The encoder was not fine-tuned (no GPU).
- One random seed per fold.
