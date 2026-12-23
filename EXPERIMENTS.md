# Experiments

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

All numbers are produced by `scripts/run_experiments.py`, `scripts/symbolic_benchmark.py` and `scripts/efficiency.py`. Raw outputs are in `results/`.

## Protocol
- Data: 87 recordings of five recipes, 27,779 frames at 0.5 Hz.
- Correct videos: 39, in five folds stratified by recipe. Per fold: three folds train, one calibrates, one tests.
- Error videos: 48, split once with seed 0 into 15 development and 33 test videos.
- Decoder costs and score weights are selected on calibration and development videos. The alarm limit uses calibration videos only. Test videos are used once.
- Training length, dropout and input variants were compared on development videos with `scripts/tune_dev.py`.

## Error detection, step boundaries known
| Score | AUROC % | AUPRC % | Order errors | Wrong actions | EgoVLP features, AUROC % |
|---|---|---|---|---|---|
| Next-step mismatch (PREGO-style) | 50.5± 1.5 | 47.3± 1.1 | 51.9 | 50.3 | 52.8 |
| Prototype threshold (EgoPED-style) | 55.4± 2.9 | 52.8± 2.8 | 64.1 | 53.8 | 53.7 |
| surprise only | 51.9± 1.8 | 49.4± 1.0 | 54.7 | 51.8 | 53.7 |
| prototype only | 54.9± 2.7 | 52.4± 3.0 | 64.8 | 53.2 | 53.1 |
| graph only | 65.5± 0.3 | 60.2± 0.3 | 84.5 | 62.3 | 65.5 |
| surprise+prototype | 54.9± 2.7 | 52.4± 3.0 | 64.8 | 53.2 | 53.1 |
| All, equal weights | 64.2± 1.2 | 65.0± 0.9 | 84.6 | 61.0 | 63.7 |
| PRISM, selected weights | 65.1± 1.4 | 64.9± 0.7 | 86.4 | 61.7 | 64.3 |

47.0% of test steps contain an error.

## Alarm limits
| Rule | Precision % | Recall % | F1 % | False alarms, correct videos % |
|---|---|---|---|---|
| Always alarm | 47.0 | 100.0 | 64.0 | 100.0 |
| PREGO-style | 47.4 | 79.7 | 59.4 | 74.5 |
| EgoPED-style | 47.1 | 96.3 | 63.2 | 94.9 |
| Graph only | 80.0 | 39.9 | 53.2 | 0.9 |
| PRISM, alpha = 0.05 | 73.6 | 44.9 | 55.5 | 5.9 |
| PRISM, alpha = 0.10 | 68.2 | 49.9 | 57.2 | 10.6 |
| PRISM, alpha = 0.20 | 63.8 | 56.8 | 59.6 | 17.2 |
| PRISM, alpha = 0.30 | 57.2 | 62.6 | 59.3 | 27.7 |

## Step recognition
The first five rows use EgoVLP features (TimeSformer-B), the last five DINOv2 ViT-S/14 features.

| Decoder | F1@0.5, correct | Accuracy, correct | Edit, correct | F1@0.5, errors | Accuracy, errors | Edit, errors |
|---|---|---|---|---|---|---|
| Frame argmax | 6.4 | 49.4 | 13.3 | 4.7 | 39.9 | 11.9 |
| Beam, no graph | 22.5 | 48.6 | 34.2 | 16.3 | 39.6 | 31.9 |
| Beam, hard graph | 23.1 | 46.4 | 38.1 | 16.1 | 37.7 | 34.2 |
| PRISM (online) | 23.3 | 48.2 | 36.8 | 16.3 | 39.2 | 33.7 |
| PRISM (end of video) | 32.9 | 50.8 | 44.9 | 26.7 | 41.8 | 41.2 |
| Frame argmax | 4.4 | 44.6 | 13.5 | 4.0 | 35.1 | 12.0 |
| Beam, no graph | 18.0 | 44.4 | 32.3 | 12.8 | 35.2 | 29.0 |
| Beam, hard graph | 16.9 | 40.0 | 32.9 | 12.7 | 33.8 | 29.4 |
| PRISM (online) | 17.7 | 44.2 | 33.0 | 12.9 | 35.0 | 29.9 |
| PRISM (end of video) | 28.1 | 47.1 | 39.6 | 19.7 | 36.8 | 34.5 |

## Unseen recipe
A recipe is left out of training. Its steps are then described only by the mean embedding of a few correct videos. Frame accuracy: raw ViT features 21.5%, PRISM embedding 29.1%, with graph decoding 26.8%, majority class 23.6%.

## Fully automatic
Frame-level AUROC 53.9%, AUPRC 44.4% at a base rate of 41.3%. Omitted steps: F1 19.1%. Order events: F1 25.4%.

## Not done
- Assembly101-O, Epic-tent-O and EgoPER were not run. Their features need Google Drive or a request to the authors. No numbers are claimed for them.
- The encoder was not fine-tuned (no GPU).
- One random seed per fold.
