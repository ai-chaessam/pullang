# 첫 교실의 움직임 채우기: 패드를 핸들처럼 꺾기(l1b, l1c)와 손 들기(l1u1, l1u2). RIFE=모델 PY=python bash seven/turn.sh
cd "$(dirname "$0")"; PY=${PY:-python3}; mkdir -p mv/l1b mv/l1c; F(){ $PY fill.py ph/$1.webp ph/$2.webp mv/$3 $4; }
F l1 l1b1 t_b1 4 & F l1b1 l1b2 t_b2 3 & F l1b2 l1b t_b3 5 & F l1 l1c2 t_c1 5 & wait
F l1c2 l1c1 t_c2 2 & F l1c1 l1c t_c3 5 & F l1 l1m l1u1 6 & F l1m l1u l1u2 6 & wait
j(){ o=$1; n=0; shift; while [ $# -gt 0 ]; do for i in $(seq 0 $2); do cp mv/$1/$(printf %02d $i).png mv/$o/$(printf %02d $((n+i))).png; done; n=$((n+$2)); shift 2; done; }
j l1b t_b1 4 t_b2 3 t_b3 5; j l1c t_c1 5 t_c2 2 t_c3 5
