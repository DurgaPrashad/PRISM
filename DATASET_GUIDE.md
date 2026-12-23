# Data

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

PRISM uses [CaptainCook4D](https://captaincook4d.github.io/captain-cook/): 384 egocentric recordings, 24 recipes, 94.5 hours, with step, error and task-graph annotations. Videos: Apache License 2.0. Annotations: MIT.

`datasets/` holds only the annotations. Videos are never stored in this repository.

| Recipe | Correct videos | Videos with errors |
|---|---|---|
| Microwave Egg Sandwich | 5 | 13 |
| Breakfast Burritos | 6 | 10 |
| Cucumber Raita | 12 | 8 |
| Ramen | 10 | 7 |
| Spiced Hot Chocolate | 6 | 10 |

These are the five recipes used by GTG2Vid (ICCV 2025).

```bash
python scripts/extract_features.py features 4 dinov2-small
```
This streams each 360p video, keeps one 768-dimensional vector every 2 s, and deletes the video. It reads a public mirror on Hugging Face. The official source is the [CaptainCook4D downloader](https://github.com/CaptainCook4D/downloader).

EgoVLP features for the comparison: `aexomir/captaincook4d-features` on Hugging Face (1 Hz, use `--stride 2 --suffix _360p_224`).

## Other datasets
| Dataset | Access | Used |
|---|---|---|
| Assembly101 and Assembly101-O | CC BY-NC 4.0, large download, PREGO features on Google Drive | No |
| Epic-tent-O | PREGO features on Google Drive | No |
| EgoPER | Request to the authors | No |

## Add a procedure
Write a task graph like those in `datasets/task_graphs`, record correct executions, annotate step times in the format of `cc4d_steps.json`, add the name to `TASKS` in `prism/data.py`, and train again.
