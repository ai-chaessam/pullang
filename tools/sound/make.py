# 효과음을 만들어 한 줄로 이어 붙인다: SND=<소리 재료 폴더> python make.py <만든 것을 둘 폴더>
# 재료와 출처는 README.md
import sys, json, subprocess, os
from multiprocessing import Pool
from kit import *
C = {}
def snd(name, loudness, n=1):
    def w(f): C[name] = (f, loudness, n); return f
    return w
G, M, V, H = 9, 12, 11, 46                      # 글로켄슈필, 마림바, 비브라폰, 하프
def run(prog, ks, gap, v=100, d=.5, t0=0, tail=.9): return play(prog, [(t0 + i * gap, k, d, v) for i, k in enumerate(ks)], tail)
def spark(t=.5, n=9, lo=84): ks = np.sort(R.choice([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], n, replace=False)) + lo; return play(G, [(i * t / n + R.uniform(0, .02), int(k), .3, 60 + R.integers(0, 30)) for i, k in enumerate(ks)], .9)
def balls(n, d, k=(.7, 1.7)): return mix(*[(d * (R.random() ** 1.6), smp(['drop_002', 'drop_003', 'drop_004', 'pop4', 'pop8'][R.integers(5)], k=R.uniform(*k)), -6 - 12 * R.random()) for _ in range(n)])
crash = lambda v=90, d=1.5: play(0, [(0, 49, d, v)], .3, drum=True)

# ---- 뛰고 부딪치기
@snd('jump', -23, 3)
def _(i): return mix((0, sweep(290 + 25 * i, 660 + 40 * i, .17, h=(1, .3, .1), bend=.7), -3), (0, smp(['pop2', 'pop5', 'pop8'][i], k=.8), -10), (.02, smp('slime_12', k=1.2 + .1 * i, hi=3500), -20))
@snd('land', -24, 3)
def _(i): return mix((0, sweep(190 - 12 * i, 72, .13, h=(1, .2)), -2), (0, smp('qubodupImpactMeat0' + str(1 + i % 2), hi=900), -6), (.01, smp(['slime_16', 'slime_13', 'slime_08'][i], 0, .2, hi=3000), -16))
@snd('dash', -20)
def _(i): return mix((0, noise(.3, 500, 2600, 1.1, .04, 4), -3), (.02, smp('swish-7', k=.62), -4), (.02, sweep(220, 520, .16), -13))
@snd('boing', -18)
def _(i): return mix((0, smp('spring_01', 0, .8, k=1.15), -5), (0, sweep(165, 470, .42, h=(1, .4, .2), vib=.09, vr=17, curve=3.5), -2), (.0, smp('pop1'), -8))
@snd('hit', -16, 2)
def _(i): return mix((0, smp('qubodupImpactMeat02', hi=2600), 0), (0, sweep(520, 110, .2, h=(1, .4, .2)), -3), (.01, smp('swish-9', k=.8), -8), (.04, smp('spring_05', 0, .35, k=1.5 + .15 * i), -9), (.03, run(G, [91, 96], .05, 70), -20))
@snd('bonk', -17)
def _(i): return mix((0, smp('wooden_02'), 0), (0, play(M, [(0, 48, .2, 120), (.0, 55, .2, 90)], .5), -4), (.05, smp('spring_04', 0, .5, k=1.2), -9), (.02, sweep(600, 210, .18), -9))
@snd('drop', -27, 3)
def _(i): return mix((0, smp('plop_02', k=.85 + .17 * i), 0), (0, sweep(420 + 60 * i, 150, .16), -8))
@snd('plop', -21, 2)
def _(i): return mix((0, smp('plop_01', k=.9 + .15 * i), -2), (.01, sweep(190, 560, .13, bend=.6), -3), (.05, smp('bubble_02', k=1.2), -12))
@snd('pit', -17)
def _(i): return room(mix((0, balls(26, .75), 0), (0, noise(.4, 1500, 500, .8, .01, 4), -13), (0, sweep(210, 60, .2), -5)), -20, .5)
@snd('splash', -16)
def _(i): return mix((0, smp('splash_04'), -2), (0, smp('splash_12', k=.85), -4), (0, sweep(260, 60, .22), -5), (.2, smp('bubble_01', k=1.1), -12), (.1, balls(6, .5, (1.6, 2.6)), -12))
@snd('splat', -17)
def _(i): return mix((0, smp('slime_05', k=.85), -1), (0, smp('splash_10', k=.8), -4), (0, sweep(230, 50, .2), -2), (.12, smp('slime_09', k=.9), -6), (.45, sweep(520, 170, .8, a=.1, curve=2, vib=.03, vr=5), -17))
@snd('slip', -18)
def _(i): return mix((0, smp('slime_15', k=.8), -7), (.1, smp('slime_03', k=.9), -8), (.12, whistle(1350, 310, 1.25, bend=1.3), -6), (1.36, sweep(150, 60, .15), -7))
@snd('throw', -21)
def _(i): return mix((0, smp('swish-9', k=.6), 0), (0, noise(.28, 2200, 700, 1.2, .03, 4), -5))
@snd('freeze', -18)
def _(i): return room(mix(*[(j * .045, smp(['glass_001', 'glass_002', 'glass_003', 'glass_004', 'bell_03'][j], hi=9000), -9) for j in range(5)], (0, run(G, [88, 91, 95, 100, 103], .05, 90), -2), (0, noise(.5, 3000, 7000, 1.5, .02, 4), -17)), -15, .8)
@snd('pluck', -18)
def _(i): return mix((0, sweep(270, 1200, .13, bend=.6, h=(1, .35, .12)), -1), (.1, smp('pop1', k=1.35), -3), (.11, run(G, [84, 91], .06, 100, .3), -7), (.11, play(45, [(0, 84, .2, 110)], .5), -7))
@snd('burst', -14)
def _(i): return room(mix((0, smp('balloon_pop.f', k=.8), 0), (0, smp('splash_03'), -4), (0, sweep(180, 45, .35), -1), (.04, smp('slime_08', k=.8), -5), (.07, run(G, [79, 84, 88, 91, 96], .05, 105), -5), (.05, crash(60, 1), -17)), -20, .6)
@snd('crumble', -15)
def _(i): return room(mix((0, noise(1.7, 420, 90, .7, .05, 2.4), -1), (0, smp('slam_02', hi=1800), -4), (.25, smp('slam_03', k=.8, hi=1500), -8), (.05, balls(38, 1.6, (.45, 1.1)), -1), (0, sweep(120, 38, 1.1, curve=3), -4), (.3, smp('slime_09', k=.7), -10)), -18, .7)
# ---- 알려 주는 소리
@snd('tap', -26)
def _(i): return mix((0, smp('pop6', k=1.1), 0), (0, sweep(620, 900, .06), -8), (0, play(M, [(0, 84, .1, 80)], .3), -8))
@snd('tick', -20)
def _(i): return mix((0, play(0, [(0, 76, .1, 115)], .3, drum=True), -2), (0, play(M, [(0, 79, .1, 110)], .5), -3))
@snd('go', -14)
def _(i): return room(mix((0, play(61, [(0, 67, .1, 110), (0, 60, .1, 110), (.13, 72, .42, 125), (.13, 76, .42, 120), (.13, 79, .42, 120), (.13, 60, .42, 120)], .5), -1), (0, play(47, [(0, 43, .1, 100), (.13, 48, .5, 127)], .8), -4), (.13, crash(90, 1.3), -11), (.13, run(G, [84, 88, 91], .04, 110), -8)), -16, .9)
@snd('card', -22)
def _(i): return room(mix((0, noise(.35, 700, 3200, 1.2, .1, 4), -9), (.03, run(H, [60, 64, 67, 72, 76, 79, 84], .042, 95, .5), 0), (.3, run(G, [96], 0, 70), -10)), -15, .9)
@snd('pick', -18)
def _(i): return room(mix((0, run(G, [84, 88, 91, 96], .055, 105, .3), 0), (0, run(M, [72, 76, 79, 84], .055, 110, .3), -3), (.2, spark(.35, 7, 96), -14), (0, smp('pop3'), -9)), -17, .7)
@snd('good', -14)
def _(i): t = [(0, 67), (.09, 72), (.18, 76), (.27, 79)]; return room(mix((0, play(M, [(a, k, .3, 118) for a, k in t] + [(.38, k, .8, 122) for k in (72, 76, 79, 84)], .8), 0), (0, play(G, [(a, k + 12, .3, 100) for a, k in t] + [(.38, 96, 1, 112)], 1), -5), (.38, play(61, [(0, k, .5, 112) for k in (60, 64, 67, 72)], .5), -4), (.38, play(48, [(0, k, .7, 100) for k in (48, 60, 67, 76)], .6), -8), (.38, crash(70, 1.4), -16), (.42, spark(.5, 9), -13)), -15, 1.1)
@snd('bad', -20)
def _(i): return room(mix((0, play(M, [(0, 67, .3, 105), (.17, 64, .3, 100), (.36, 60, .5, 100)], .7), 0), (0, play(45, [(0, 55, .3, 105), (.17, 52, .3, 100), (.36, 48, .5, 105)], .7), -3), (.36, sweep(300, 190, .5, a=.03, curve=3, vib=.03, vr=6), -15)), -17, .8)
@snd('drum', -17)
def _(i): n = 62; return room(mix((0, play(0, [(j * .037, 38, .05, 22 + 88 * (j / n) ** 1.5) for j in range(n)], .3, drum=True), -2), (0, play(47, [(j * .06, 43 + (j > 24), .1, 20 + 95 * (j / 38) ** 1.6) for j in range(38)], .6), -1), (.35, play(119, [(0, 60, 1.95, 90)], .05), -8)), -18, .8)
@snd('fanfare', -14)
def _(i):
    s = .15; br = [(0, 67), (s, 67), (2 * s, 67), (3 * s, 72), (6 * s, 67), (8 * s, 72)]; ch = 10 * s; hi = [(a, k, .13 if a < 3 * s else .28, 115) for a, k in br] + [(ch, k, 1.5, 124) for k in (72, 76, 79, 84)]; lo = [(a, k - 12, .13 if a < 3 * s else .28, 105) for a, k in br] + [(ch, k, 1.5, 118) for k in (48, 55, 60, 64)]
    return room(mix((0, play(56, hi, .7), -1), (0, play(57, lo, .7), -3), (0, play(47, [(0, 43, .1, 100), (3 * s, 48, .3, 115), (6 * s, 43, .2, 105), (8 * s, 48, .2, 110)] + [(ch + j * .06, 48, .1, 90 + j) for j in range(20)], .9), -3), (3 * s, crash(80, .9), -12), (ch, crash(120, 2.2), -7), (ch, run(G, [84, 88, 91, 96, 100, 103], .07, 110), -7), (ch, spark(1, 10, 91), -13), (ch - .1, fade(play(126, [(0, 60, 2.6, 110), (0, 67, 2.6, 90)], .3), .3, 1.2), -7)), -15, 1.4)
@snd('gong', -18)
def _(i): return room(play(V, [(0, 79, 1, 105), (.2, 72, 1.3, 105), (.2, 64, 1.3, 80)], 1), -14, 1)
# ---- 카트
@snd('count', -15)
def _(i): return room(mix((0, play(M, [(0, 67, .3, 125), (0, 55, .3, 115)], .5), 0), (0, play(G, [(0, 79, .4, 105)], .6), -4), (0, play(47, [(0, 43, .3, 105)], .5), -4), (0, sweep(784, 784, .22, curve=3, h=(1, 0, .2)), -11)), -18, .7)
@snd('start', -12)
def _(i): return room(mix((0, play(61, [(0, k, .55, 125) for k in (60, 67, 72, 76, 79)], .5), 0), (0, play(55, [(0, 60, .4, 105)], .4), -5), (0, play(G, [(0, 91, .8, 120), (.07, 96, .8, 110)], .9), -4), (0, play(47, [(0, 48, .5, 127)], .8), -2), (0, crash(105, 1.4), -9), (.02, noise(.9, 300, 2600, 1, .12, 3.2), -8), (0, sweep(784 * 2, 784 * 2, .45, curve=3, h=(1, 0, .2)), -13)), -17, .9)
def jet(d, k=1): return mix((0, noise(d, 420 * k, 3600 * k, .8, .03, 3.6, .5), -1), (0, smp('thruster/space', .4, .4 + d, hi=5000), -9), (0, sweep(95 * k, 420 * k, d * .8, a=.02, curve=3.4, h=(1, .6, .45, .3, .2), bend=.6), -9))
@snd('boost', -13)
def _(i): return room(mix((0, jet(.95), 0), (0, smp('boost_0', k=.8), -6), (0, sweep(150, 48, .3), -3), (.05, run(G, [79, 84, 91], .05, 90), -14)), -20, .6)
@snd('mini', -17)
def _(i): return mix((0, jet(.5, 1.4), 0), (0, smp('boost_0', k=1.2), -7))
@snd('charge1', -21)
def _(i): return mix((0, run(G, [88, 95], .05, 100, .3), 0), (0, sweep(700, 1500, .16, bend=.7), -12), (0, noise(.2, 3500, 6500, 2, .02, 4), -14))
@snd('charge2', -18)
def _(i): return mix((0, run(G, [91, 96, 100, 103], .04, 112, .3), 0), (0, sweep(900, 2300, .2, bend=.7), -12), (0, noise(.3, 4000, 8000, 2, .02, 4), -12))
@snd('hop', -24)
def _(i): return mix((0, sweep(260, 520, .1), -3), (0, smp('spring_05', 0, .22, k=1.9), -7), (0, smp('swish-12', k=.9), -9))
@snd('box', -16)
def _(i): return room(mix((0, smp('balloon_pop.f', k=1.5), -2), (0, smp('plop_01', k=1.2), -4), (.02, run(G, [91, 98, 103], .04, 95, .2), -5), (.03, smp('glass_002', k=1.2), -12)), -20, .5)
@snd('item', -16)
def _(i): return room(mix((0, run(M, [72, 79, 76, 84, 79, 88], .06, 105, .12), -2), (.37, play(G, [(0, k, .7, 115) for k in (84, 91, 96)], .9), 0), (.37, play(V, [(0, k, .6, 100) for k in (72, 76, 79)], .7), -4), (.4, spark(.4, 8, 91), -13)), -17, .7)
@snd('toss', -19)
def _(i): return mix((0, smp('swish-9', k=.55), -1), (.05, whistle(700, 1500, .45, bend=.6), -14), (.5, whistle(1500, 620, .5, bend=1.6), -14))
@snd('warn', -17)
def _(i): f = lambda k, t: (t, filt(sweep(k, k, .11, curve=1.6, h=(1, 0, .33, 0, .2)), 300, 4000), -3); return mix(*[f([1319, 1047][j % 2], j * .12) for j in range(6)])
@snd('goo', -16)
def _(i): return mix((0, smp('slime_05', k=.7), 0), (.05, smp('slime_09', k=.7), -2), (0, sweep(260, 60, .3, vib=.1, vr=14), -2), (.3, smp('slime_03', k=.75), -5), (.5, smp('bubble_01', k=.7), -10))
@snd('shield', -17)
def _(i): return room(mix((0, sweep(240, 940, .45, a=.05, curve=2.4, h=(1, .15), vib=.03, vr=9), -3), (0, smp('bubble_03', k=.8), -9), (.2, play(V, [(j * .06, k, .8, 95) for j, k in enumerate((76, 83, 88))], .8), -3), (.2, noise(.6, 2500, 5000, 2, .1, 3), -18)), -14, .9)
@snd('unshield', -16)
def _(i): return room(mix((0, smp('balloon_pop.f', k=1.2), 0), (0, smp('splash_09'), -4), (.03, smp('glass_004'), -10), (.02, balls(8, .4, (1.5, 2.6)), -8)), -20, .5)
@snd('wall', -15)
def _(i): return mix((0, smp('slam_04', hi=3000), 0), (0, sweep(210, 60, .2), -1), (.02, smp('spring_04', 0, .45, k=1.1), -8), (0, smp('wooden_01', k=.8), -5))
@snd('bump', -18, 2)
def _(i): return mix((0, smp('qubodupImpactMeat02', hi=2000), 0), (0, sweep(330 + 40 * i, 130, .16, vib=.1, vr=20), -2), (.03, smp('spring_05', 0, .3, k=1.4 + .2 * i), -8))
@snd('kland', -16)
def _(i): return mix((0, smp('slam_03', hi=1200), 0), (0, sweep(170, 48, .22), 0), (.03, smp('spring - Region #5', k=.9), -9), (.02, noise(.35, 2600, 900, .9, .01, 4), -9))
@snd('trick', -16)
def _(i): return room(mix((0, run(G, [84, 88, 91, 96, 100, 103], .038, 110, .3), 0), (0, smp('swish-9', k=.6), -6), (0, sweep(400, 1200, .22, bend=.7), -11), (.2, spark(.4, 8, 96), -13)), -17, .7)
@snd('spin', -15)
def _(i): return mix((0, smp('slime_05', k=.8), -3), (0, sweep(900, 260, 1.15, a=.01, curve=1.6, h=(1, .3, .1), vib=.24, vr=6.2), -4), (0, noise(.8, 1400, 700, 2.5, .02, 2.5), -11), (1.1, smp('spring_01', 0, .5, k=1.2), -10))
@snd('fall', -16)
def _(i): return mix((0, whistle(1500, 260, 1.15, bend=1.2), -5), (1.1, smp('splash_05', k=.7), -5), (1.1, sweep(160, 45, .3), -3))
@snd('back', -18)
def _(i): return room(mix((0, noise(.35, 600, 4000, 1.5, .28, 9), -8), (.28, smp('pop1'), -2), (.28, sweep(240, 620, .2), -3), (.3, run(G, [79, 84, 91], .05, 95), -6)), -17, .6)
@snd('rocket', -12)
def _(i): return room(mix((0, smp('explosion', k=.75), -1), (0, sweep(190, 38, .45), 0), (.03, jet(1.5, .8), -1), (.0, sweep(220, 1300, 1.1, a=.05, curve=2, h=(1, .5, .3, .2), bend=.7), -14), (.1, smp('rocket_engine', 0, 1.6, k=1.6), -7)), -18, .8)
@snd('pass', -22, 2)
def _(i): return mix((0, noise(.55, 1500, 420, 1, .16, 4), 0), (0, filt(sweep(210, 120, .5, a=.16, curve=3, h=(1, .7, .5, .4, .3)), 0, 1800), -6))
@snd('up', -20)
def _(i): return mix((0, run(G, [84, 91], .07, 105, .3), 0), (0, run(M, [72, 79], .07, 110, .2), -3))
@snd('down', -24)
def _(i): return run(M, [71, 65], .09, 95, .2)
@snd('horn', -16)
def _(i): return room(mix((0, play(61, [(0, k, .16, 118) for k in (72, 77, 81)] + [(.22, k, .16, 118) for k in (72, 77, 81)] + [(.44, k, .5, 124) for k in (74, 79, 83, 86)], .4), 0), (.44, crash(60, 1), -15), (.44, run(G, [86, 91, 95], .04, 110), -7)), -16, .8)
@snd('finish', -13)
def _(i): return room(mix((0, play(56, [(0, 74, .12, 115), (.13, 74, .12, 115), (.26, 78, .3, 120), (.58, 74, .14, 115), (.74, 81, 1.1, 126), (.74, 78, 1.1, 118), (.74, 86, 1.1, 118)], .6), 0), (0, play(57, [(0, 62, .12, 105), (.13, 62, .12, 105), (.26, 66, .3, 110), (.58, 62, .14, 105), (.74, 50, 1.1, 120), (.74, 57, 1.1, 115), (.74, 62, 1.1, 115)], .6), -3), (0, play(47, [(0, 45, .1, 100), (.26, 50, .2, 115), (.74, 50, .6, 127)], .8), -3), (.74, crash(115, 1.8), -8), (.74, run(G, [86, 90, 93, 98, 102], .06, 110), -7), (.5, fade(play(126, [(0, 60, 2, 110), (0, 65, 2, 95)], .3), .25, 1), -7)), -16, 1.1)

# ---- 눈싸움: 뽀드득 뭉치고, 퍽 부서진다
def crunch(k=1., n=2): return mix(*[(j * .07, smp(f'snow_step_dry-0{1 + int(R.integers(4))}', 0, .22, k=k * R.uniform(.9, 1.15)), -j * 3) for j in range(n)])
def powder(d=.35, f=3800): return noise(d, f, f * .35, .8, .004, 5)
@snd('fling', -21, 3)
def _(i): return mix((0, smp(['swish-9', 'swish-7', 'swish-12'][i], k=.72), 0), (0, noise(.24, 1700, 3600, 1.1, .05, 4), -6), (0, crunch(1.5, 1), -10), (.02, sweep(300, 620, .13, bend=.7), -13))
@snd('pack', -25, 3)
def _(i): return mix((0, smp(f'snow_step_wet-0{i * 3 + 1}', 0, .24, k=1.3), 0), (.08, crunch(1.6, 1), -5), (.09, sweep(420 + 50 * i, 760, .08), -9))
@snd('puff', -21, 3)
def _(i): return mix((0, crunch(.95 + .1 * i, 1), 0), (0, powder(.28), -4), (0, sweep(210, 80, .11, h=(1, .2)), -5))
@snd('pow', -14, 2)
def _(i): return room(mix((0, crunch(.72, 2), 0), (0, smp('qubodupImpactMeat02', hi=2400), -2), (0, powder(.5, 5200), -5), (0, sweep(330, 70, .2, h=(1, .35, .15)), -1), (.05, smp('spring_05', 0, .3, k=1.5 + .2 * i), -12), (.03, run(G, [91, 98], .05, 95), -13)), -22, .5)
@snd('snowman', -16)
def _(i): return room(mix((0, crunch(.6, 4), 0), (0, powder(.7, 4500), -5), (0, sweep(300, 62, .32, h=(1, .35, .1)), -1), (.16, run(G, [100, 95, 91, 88], .07, 95), -7), (.42, play(M, [(0, 60, .2, 110), (.12, 55, .4, 105)], .5), -4), (.34, smp('glass_002', hi=9000), -13)), -17, .8)
@snd('thaw', -15)
def _(i): return room(mix((0, crunch(.9, 3), -1), (0, powder(.6, 6000), -6), (.02, smp('balloon_pop.f', k=1.1), -7), (.04, sweep(190, 760, .24, h=(1, .4, .2), vib=.06, vr=14), -2), (.1, run(M, [72, 76, 79, 84], .055, 112, .3), -3), (.1, run(G, [84, 88, 91, 96, 100], .055, 105, .3), -3)), -17, .7)
@snd('rumble', -15)
def _(i): return room(mix((0, noise(2.1, 160, 90, .8, .12, 1.6), 0), *[(j * .16, crunch(.42, 1), -5 - j * .7) for j in range(12)], (0, sweep(90, 46, 1.8, a=.1, curve=1.8, vib=.12, vr=7, h=(1, .5, .3)), -2)), -20, .5)
@snd('crash', -13)
def _(i): return room(mix((0, crunch(.45, 5), 0), (0, smp('slam_03', hi=1500), -1), (0, sweep(170, 38, .5), 0), (0, powder(1.1, 5200), -3), (.05, noise(1., 700, 160, .8, .02, 4), -4), (.08, run(G, [103, 98, 95, 91], .06, 85), -14)), -18, .8)

# ---- 대왕 문어: 물속이라 보글거리고, 문어는 고무처럼 쩍쩍 붙는다
def bubs(n, d, k=(.8, 1.9)): return mix(*[(d * R.random() ** 1.2, smp(['bubble_01', 'bubble_02', 'bubble_03', 'drop_003', 'plop_02'][R.integers(5)], k=R.uniform(*k)), -5 - 10 * R.random()) for _ in range(n)])
@snd('swim', -24, 3)
def _(i): return mix((0, smp(['swish-7', 'swish-9', 'swish-12'][i], k=.55, hi=2600), -3), (0, sweep(210 + 30 * i, 520 + 50 * i, .2, a=.02, bend=.7), -6), (.03, bubs(4, .22, (1.2, 2.)), -3))
@snd('bubble', -20)
def _(i): return mix((0, bubs(16, .75, (.8, 1.9)), 0), (0, sweep(180, 760, .6, a=.08, curve=1.6, vib=.05, vr=11), -8))
@snd('ink', -17)
def _(i): return mix((0, smp('slime_05', k=.75), 0), (0, smp('splash_10', k=.7), -4), (0, sweep(280, 60, .3, vib=.08, vr=13), -2), (.25, smp('slime_09', k=.75), -5), (.4, bubs(6, .5, (.6, 1.1)), -7))
@snd('squash', -16)
def _(i): return mix((0, smp('slime_08', k=.8), -1), (0, sweep(620, 130, .22, h=(1, .4, .2)), -2), (.16, sweep(150, 430, .35, vib=.12, vr=19, curve=3), -5), (.02, smp('spring_04', 0, .5, k=1.2), -9))
@snd('bop', -15, 3)
def _(i): return mix((0, smp('qubodupImpactMeat0' + str(1 + i % 2), hi=2400), 0), (0, sweep(210 + 25 * i, 92, .16, h=(1, .4, .15)), -1), (.03, sweep(150 + 20 * i, 420 + 40 * i, .26, vib=.13, vr=18, curve=3.4), -6), (.01, smp('slime_1' + str(2 + i), k=.9, hi=3600), -8), (.03, run(G, [[88, 95], [91, 98], [86, 93]][i], .045, 92), -10))
@snd('pearl', -13)
def _(i): return room(mix((0, run(H, [60, 64, 67, 72, 76, 79, 84, 88], .045, 105, .6), -2), (.1, run(G, [84, 88, 91, 96, 100, 103], .06, 112, .5), -1), (.42, play(61, [(0, k, .5, 118) for k in (72, 76, 79, 84)], .6), -3), (.42, play(47, [(0, 48, .4, 115)], .8), -5), (.5, spark(.7, 11, 91), -8), (0, bubs(8, .6, (1., 1.9)), -10)), -15, 1.)
@snd('octoko', -11)
def _(i): return room(mix((0, smp('slam_02', hi=1800), 0), (0, sweep(130, 34, .6), 0), (.1, whistle(1250, 240, 1.2, bend=1.2), -8), (1.25, smp('slam_03', k=.8, hi=1600), -2), (1.25, sweep(100, 32, .5), -1), (.05, bubs(26, 1.5, (.5, 1.6)), -4), (1.35, play(61, [(0, k, .12, 118) for k in (67, 72, 76)] + [(.15, k, .9, 126) for k in (72, 76, 79, 84)], .7), -2), (1.5, crash(95, 1.6), -10), (1.5, spark(.9, 11, 88), -8)), -17, 1.)
@snd('grab', -16)
def _(i): return mix((0, smp('slime_05', k=1.1), -2), (0, sweep(160, 720, .22, bend=.8, h=(1, .4, .2)), -2), (.2, smp('pop1', k=.7), -4), (.24, run(M, [66, 60], .12, 112, .3), -5), (.22, sweep(240, 520, .3, vib=.1, vr=14, curve=3), -9))
@snd('gulp', -18)
def _(i): return mix((0, sweep(92, 260, .5, a=.12, curve=2, h=(1, .5, .3, .15), vib=.07, vr=12), 0), (.1, bubs(7, .45, (.5, 1.)), -4), (.5, smp('plop_01', k=.6), -4))
@snd('rise', -21, 2)
def _(i): return mix((0, sweep(78 + 12 * i, 215 + 25 * i, .75, a=.1, curve=1.6, h=(1, .55, .35, .2, .1), vib=.05, vr=9), 0), (0, noise(.75, 260, 900, .9, .25, 2.5), -7), (.1, bubs(6, .6, (.6, 1.2)), -7))
@snd('slam', -12, 2)
def _(i): return room(mix((0, smp(['slam_02', 'slam_04'][i], hi=1700), 0), (0, sweep(135, 36, .45), 1), (0, smp('splash_04', k=.7, hi=3200), -4), (.01, smp('slime_08', k=.6), -4), (.05, noise(.8, 620, 130, .8, .02, 4), -5), (.08, bubs(10, .7, (.6, 1.4)), -8)), -21, .6)
@snd('sweep', -14)
def _(i): return mix((0, noise(1.7, 260, 1100, .9, .5, 2.2), 0), (.25, smp('swish-9', k=.32), -2), (.7, smp('swish-7', k=.35), -3), (0, sweep(70, 150, 1.4, a=.3, curve=1.6, h=(1, .5, .3)), -5), (.2, bubs(12, 1.3, (.7, 1.6)), -9))
@snd('splot', -21, 3)
def _(i): return mix((0, smp(['slime_09', 'slime_12', 'slime_16'][i], k=.75), 0), (0, sweep(260 - 30 * i, 80, .15), -4), (.04, smp('drop_002', k=.7 + .1 * i), -6))
@snd('jet', -11)
def _(i): return room(mix((0, noise(1.5, 900, 2600, .7, .05, 2.6, .5), 0), (0, smp('splash_04', k=.8), -2), (.25, smp('splash_12', k=.7), -4), (0, sweep(160, 46, .6), -1), (0, bubs(24, 1.3, (.7, 1.8)), -5), (.1, sweep(300, 900, .5, vib=.06, vr=13), -14)), -19, .7)
@snd('whale', -14)
def _(i): return room(mix((0, sweep(150, 390, .85, a=.2, curve=1.2, h=(1, .5, .22, .1), vib=.03, vr=5), 0), (.8, sweep(400, 205, 1.05, a=.12, curve=1.8, h=(1, .5, .22, .1), vib=.045, vr=5.5), 0), (.2, bubs(9, 1.4, (.6, 1.2)), -9), (1.1, run(H, [67, 72, 76, 79], .07, 90, .6), -7)), -9, 1.4)

OCTO = 'swim bubble ink squash bop pearl octoko grab gulp rise slam sweep splot jet whale'.split()
SNOW = 'fling pack puff pow snowman thaw rumble crash'.split()
KART = 'count start boost mini charge1 charge2 hop box item toss warn goo shield unshield wall bump kland trick spin fall back rocket pass up down horn finish'.split()
# ---- 이어지는 소리(엔진, 미끄러짐, 바람, 분사): 끝과 처음이 맞물리게 겹친다
def around(x, d, x2=.35):
    n, m = int(d * SR), int(x2 * SR); y = pad(st(x), n + m)[:, :n + m].copy(); w = np.sqrt(np.linspace(0, 1, m)); y[:, :m] = y[:, :m] * w + y[:, n:n + m] * w[::-1]; return y[:, :n]
def raw(name, d, a=0, **k):
    x = smp(name, k=k.pop('k', 1), r=.001); return filt(x[:, int(a * SR):int((a + d) * SR)], k.get('lo', 0), k.get('hi', 0))
def skid(d):
    n = int(d * SR); t = np.arange(n) / SR; w = filt(R.standard_normal(n), 0, 14); w /= abs(w).max(); f = 860 * (1 + .035 * w + .012 * np.sin(2 * np.pi * 7 * t)); p = 2 * np.pi * np.cumsum(f) / SR; g = filt(R.standard_normal(n), 0, 30); g = .65 + .35 * g / abs(g).max()
    sq = (np.sin(p) + .5 * np.sin(2.02 * p) + .3 * np.sin(3.01 * p) + .5 * np.sin(1.19 * p)) * g; sand = filt(R.standard_normal((2, n)), 1200, 5200) * .5; return filt(np.stack([sq, sq]) * .38 + sand, 400, 5000)
def loops():
    e = lambda i: mix((0, raw(f'motorseamless{i:02d}', 4, hi=2600, lo=45)[:, :4 * SR], 0))
    air = np.stack([R.standard_normal(3 * SR) for _ in 'LR']); L = {'e1': (e(1), -20), 'e2': (e(5), -20), 'e3': (e(9), -20), 'e4': (e(13), -20), 'skid': (around(skid(2.4), 2), -22), 'wind': (around(filt(air, 250, 1100), 2.5), -24), 'jet': (around(mix((0, raw('fire seamless', 2.9, hi=2600), -2), (0, filt(air[:, :int(2.9 * SR)], 500, 3600), -4)), 2.4), -20)}
    return {k: v[0] * db(v[1] - loud(v[0])) for k, v in L.items()}

def one(a): name, i = a; f, l, n = C[name]; R.bit_generator.state = np.random.default_rng(zlib.crc32(name.encode()) + i).bit_generator.state; return level(f(i), l)
def sheet(clips, out, br, ch):
    parts, at, t = [np.zeros((2, int(.1 * SR)))], {}, .1; c = np.zeros((2, int(.12 * SR))); c[:, 0:8] = .9; parts.append(c); t += .12      # 맨 앞 0.1초의 '딱'으로 기기마다 다른 밀림을 잰다
    for name, y, lp in clips:
        if lp: q = int(.12 * SR); y2 = np.concatenate([y[:, -q:], y, y[:, :q]], 1); at[name] = [round(t + .12, 4), round(y.shape[1] / SR, 5)]
        else: y2 = y; at.setdefault(name, []).append([round(t, 4), round(y.shape[1] / SR, 4)])
        g = np.zeros((2, int(np.ceil((y2.shape[1] / SR + .07) * 1000) / 1000 * SR))); g[:, :y2.shape[1]] = y2; parts.append(g); t += g.shape[1] / SR
    x = np.concatenate(parts, 1); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ac', str(ch), '-c:a', 'libmp3lame', '-b:a', br, out], input=x.T.astype(np.float32).tobytes(), check=True); return at
if __name__ == '__main__':
    MORE = {'snow': SNOW, 'octo': OCTO}; only = next((k for k in MORE if '--' + k in sys.argv), None); sys.argv = [a for a in sys.argv if a != f'--{only}']      # --snow, --octo: 그 맵 소리만 다시 만든다
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); jobs = [(k, i) for k, v in C.items() for i in range(v[2]) if not only or k in MORE[only]]; own = KART + SNOW + OCTO
    with Pool(4) as p: res = p.map(one, jobs, 1)
    pick = lambda f: [(k, y, 0) for (k, i), y in zip(jobs, res) if f(k)]
    if len(sys.argv) > 2:                        # 따로따로도 남긴다(확인용)
        import soundfile as sf; os.makedirs(sys.argv[2], exist_ok=True); [sf.write(f'{sys.argv[2]}/{k}{i}.wav', y.T, SR) for (k, i), y in zip(jobs, res)]; [sf.write(f'{sys.argv[2]}/loop-{k}.wav', y.T, SR) for k, y in loops().items() if not only]
    new = {n: sheet(pick(lambda k: k in l), f'{out}/{n}.mp3', '112k', 2) for n, l in MORE.items() if only in (None, n)}
    if only: m = {**json.load(open(out + '/sfx.json')), **new}
    else: m = {**new, 'sfx': sheet(pick(lambda k: k not in own), out + '/sfx.mp3', '112k', 2), 'kart': sheet(pick(lambda k: k in KART), out + '/kart.mp3', '112k', 2), 'loops': sheet([(k, y, 1) for k, y in loops().items()], out + '/loops.mp3', '80k', 1)}
    json.dump(m, open(out + '/sfx.json', 'w'), separators=(',', ':')); print({k: len(v) for k, v in m.items()}, {f: os.path.getsize(f'{out}/{f}') // 1000 for f in os.listdir(out)})
