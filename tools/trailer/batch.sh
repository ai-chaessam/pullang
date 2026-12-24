#!/bin/bash
# batch.sh 너비 높이 폴더 [장면…]
cd "$(dirname "$0")"; W=$1; H=$2; D=$3; shift 3
declare -A L=([isle]=120 [faces]=60 [rev]=60 [k1]=60 [k2]=60 [k3]=60 [t1]=60 [t2]=60 [c1]=60 [c2]=60 [r1]=45 [r2]=45 [d1]=45 [d2]=60 [f1]=45 [f2]=60 [m1]=15 [m2]=15 [m3]=15 [m4]=15 [m5]=15 [m6]=15 [m7]=15 [m8]=15 [end]=210)
[ $# = 0 ] && set -- isle faces rev k1 k2 k3 t1 t2 c1 c2 r1 r2 d1 d2 f1 f2 m1 m2 m3 m4 m5 m6 m7 m8 end
for s in "$@"; do n=${L[$s]}; for ((a=0;a<n;a+=60)); do b=$((a+60)); ((b>n)) && b=$n; echo "$s $a-$b"; done; done | xargs -P 4 -L1 sh -c 'node shoot.cjs $0 '$W' '$H' 30 '$D'/$0 $1 2>&1 | grep -v "GL Driver\|ready"' > log_$D.txt 2>&1; echo done >> log_$D.txt
