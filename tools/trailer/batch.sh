#!/bin/bash
# batch.sh 너비 높이 폴더 [장면…]
cd "$(dirname "$0")"; W=$1; H=$2; D=$3; shift 3
# 한 박 = 13장 (138.46 BPM, 30fps). 네 박 = 52장
declare -A L=([isle]=104 [faces]=52 [rev]=52 [end]=195 [m3]=40)
for s in k1 k2 k3 o1 o2 g1 g2 h1 h2 s1 s2 mo1 mo2 kk1 kk2 f3; do L[$s]=52; done
for s in c1 c2 d1 d3 t1 r1 r2; do L[$s]=26; done
for s in m1 m2 m4 m5 m6 m8 f4 ns1 ns2 no1 no2 nh1 nh2 ng1 ng2 nk1 nk2 nm1 nm2; do L[$s]=13; done
[ $# = 0 ] && set -- isle faces rev k1 k2 k3 o1 o2 g1 g2 h1 h2 s1 s2 mo1 mo2 c1 c2 kk1 kk2 d1 d3 t1 m3 r1 r2 f3 m2 no2 ng2 nh1 ns2 nm1 nk1 m1 m4 m5 f4 m6 no1 ng1 nh2 ns1 nm2 nk2 m8 end
for s in "$@"; do n=${L[$s]}; for ((a=0;a<n;a+=52)); do b=$((a+52)); ((b>n)) && b=$n; echo "$s $a-$b"; done; done | xargs -P 4 -L1 sh -c 'node shoot.cjs $0 '$W' '$H' 30 '$D'/$0 $1 2>&1 | grep -v "GL Driver\|ready"' > log_$D.txt 2>&1; echo done >> log_$D.txt
