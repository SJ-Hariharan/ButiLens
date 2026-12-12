"""Fit a small impression classifier with NumPy, then quantize its dense weights.

Run 'node --import tsx lab/features.ts' first. Only synthetic development
prints enter training. Split entire images so adjacent impressions never cross
from the training set to validation. Blind evaluation is a separate command.
"""
import base64
import hashlib
import json
from pathlib import Path
import numpy as np

SOURCE = Path(".work/features.csv")
DEST = Path("src/vision/model.json")
RNG = np.random.default_rng(40271)
DATA = np.loadtxt(SOURCE, delimiter=",")
GROUPS, Y, RAW = DATA[:, 0].astype(int), DATA[:, 1].astype(int), DATA[:, 2:]
TRAIN = GROUPS % 7 != 0
X = RAW[TRAIN]
LOW, HIGH = np.quantile(X, [.005, .995], axis=0)
CENTER = np.clip(X, LOW, HIGH).mean(axis=0)
STD = np.clip(X, LOW, HIGH).std(axis=0).clip(.02)
ALL = np.clip((RAW - CENTER) / STD, -5, 5)
DIM = [X.shape[1], 32, 16, 5]
PARAMS = []
for nin, nout in zip(DIM[:-1], DIM[1:]):
    PARAMS += [RNG.normal(0, (2/nin)**.5, (nin,nout)), np.zeros(nout)]
M, V = [[np.zeros_like(t) for t in PARAMS] for _ in range(2)]
COUNTS = np.bincount(Y[TRAIN], minlength=5)
WEIGHT = (COUNTS.max() / COUNTS)**.52
WEIGHT /= WEIGHT[Y[TRAIN]].mean()

def predict(x, params):
    cache = [x]
    for i in range(0,len(params),2):
        y = cache[-1] @ params[i] + params[i+1]
        if i == len(params)-2:
            p = np.exp(y - y.max(axis=1, keepdims=True))
            cache.append(p / p.sum(axis=1, keepdims=True))
        else:
            cache.append(np.maximum(0,y))
    return cache

def step(ids, t, rate):
    acts = predict(ALL[ids], PARAMS)
    labels = Y[ids]
    grad = (acts[-1]-np.eye(5)[labels])*WEIGHT[labels,None]/len(labels)
    gradients = [None]*len(PARAMS)
    for i in range(len(PARAMS)-2,-1,-2):
        prev = acts[i//2]
        gradients[i] = prev.T @ grad + .00015*PARAMS[i]
        gradients[i+1] = grad.sum(axis=0)
        grad = (grad @ PARAMS[i].T)*(prev>0)
    for i,grad in enumerate(gradients):
        M[i] = .9*M[i]+.1*grad
        V[i] = .999*V[i]+.001*grad*grad
        PARAMS[i] -= rate*(M[i]/(1-.9**t))/((V[i]/(1-.999**t))**.5+1e-8)

def metrics(params):
    y = Y[~TRAIN]
    prob = predict(ALL[~TRAIN], params)[-1]
    matrix = np.zeros((5,5),dtype=int)
    np.add.at(matrix, (y,prob.argmax(axis=1)),1)
    return -np.log(prob[np.arange(len(y)), y]+1e-12).mean(), matrix

print("Training counts", COUNTS, "dimensions", DIM)
t, minimum = 0, float('inf')
for epoch in range(36):
    order = RNG.permutation(np.flatnonzero(TRAIN))
    for i in range(0,len(order),192):
        t += 1
        step(order[i:i+192],t,.0035 if epoch<24 else .0009)
    loss,matrix = metrics(PARAMS)
    if loss<minimum:
        minimum,best = loss,[p.copy() for p in PARAMS]
    if epoch%6==5: print(f"Epoch {epoch+1}, validation log loss {loss:.5f}")

def rounded(a):
    return np.round(a,7).tolist()

layers, dequantized = [],[]
for i in range(0,len(best),2):
    w,b = best[i:i+2]
    scale = np.abs(w).max()/127
    q = np.rint(w/scale).astype(np.int8)
    layers.append(dict(weights=base64.b64encode(q.tobytes()).decode(),
                       scale=float(scale),bias=rounded(b)))
    dequantized.extend([q*scale,b])
loss,matrix = metrics(dequantized)
print("Quantized validation matrix (true classes = rows), loss", loss)
print(matrix)
model = dict(labels=["usual","missing","faint","partial","extra"],
             center=rounded(CENTER),std=rounded(STD),layers=layers,
             trainingCounts=COUNTS.tolist(),validation=matrix.tolist(),
             sourceDigest=hashlib.sha256(SOURCE.read_bytes()).hexdigest())
DEST.write_text(json.dumps(model, separators=(',',':'))+'\n')
print("Wrote", DEST, DEST.stat().st_size, "bytes")
