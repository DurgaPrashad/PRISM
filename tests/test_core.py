import numpy as np
import pytest

from prism.decode import DecodeCfg, cgbf, segments
from prism.errors import conformal_threshold, ecdf, proto_distance, symbolic
from prism.graph import TaskGraph, load_graphs
from prism.metrics import auprc, auroc, edit_score, f1_counts, prf


@pytest.fixture
def g():
    return TaskGraph("t", [1, 2, 3, 4], {i: str(i) for i in range(1, 5)}, {3: {1, 2}, 4: {3}})


def emit(seq, n=5, S=4, p=0.9):
    y = np.repeat(seq, n)
    P = np.full((len(y), S + 1), (1 - p) / S)
    P[np.arange(len(y)), y] = p
    return np.log(P), y


def test_all_24_graphs_load_and_match_annotations():
    G = load_graphs("datasets")
    assert len(G) == 24 and all(not x.unmatched for x in G.values())


def test_decoder_recovers_clean_sequence(g):
    lp, y = emit([1, 0, 2, 3, 4])
    on, fin = cgbf(lp, g, DecodeCfg(kappa=3))
    assert (fin == y).all() and (on == y).mean() > 0.6


def test_decoder_is_causal(g):
    lp, _ = emit([1, 2, 3, 4])
    lp2 = lp.copy(); lp2[12:] = np.log(0.2)
    assert (cgbf(lp, g)[0][:12] == cgbf(lp2, g)[0][:12]).all()


def test_soft_graph_keeps_strong_evidence_of_wrong_order(g):
    lp, y = emit([1, 3, 2, 4], n=8, p=0.97)
    assert [s[0] for s in segments(cgbf(lp, g, DecodeCfg(3, 3, 3))[1])] == [1, 3, 2, 4]


def test_hard_graph_cannot_show_wrong_order(g):
    lp, y = emit([1, 3, 2, 4], n=8, p=0.97)
    assert [s[0] for s in segments(cgbf(lp, g, DecodeCfg(3, 1e3, 1e3))[1])] != [1, 3, 2, 4]


def test_symbolic_flags(g):
    out, miss = symbolic(g, [1, 3, 2, 3])
    assert out[1]["unmet"] == [2] and out[2]["late"] and out[3]["repeat"] and miss == [4]
    out, miss = symbolic(g, [2, 1, 3, 4])
    assert not any(o["flag"] for o in out) and miss == []


def test_worked_example_from_paper():
    p, r, f = prf(80, 10, 20)
    assert round(p, 4) == 0.8889 and r == 0.8 and round(f, 4) == 0.8421


def test_metrics():
    assert auroc([0, 0, 1, 1], [0.1, 0.2, 0.3, 0.4]) == 1 and auroc([0, 1], [0.5, 0.5]) == 0.5
    assert auprc([0, 0, 1, 1], [0.1, 0.2, 0.3, 0.4]) == 1 and auprc([0, 1, 0, 1], [1, 1, 1, 1]) == 0.5
    a = np.array([1, 1, 0, 2, 2])
    assert edit_score(a, a) == 100 and f1_counts(a, a) == (2, 0, 0)


def test_conformal_controls_false_alarms():
    r = np.random.default_rng(0)
    f = [np.mean(r.random(500) >= conformal_threshold(r.random(99), 0.1)) for _ in range(200)]
    assert np.mean(f) <= 0.105
    assert conformal_threshold([0.1, 0.2], 0.1) == float("inf")


def test_scores_are_bounded():
    assert 0 <= ecdf([1, 2, 3], 9) < 1 and ecdf([1, 2, 3], 0) == 0
    z = np.eye(3)
    assert proto_distance(z[:1], {1: z[:1]}, 1) < 1e-6 and np.isnan(proto_distance(z, {}, 1))
