#!/bin/bash
# tall.sh [장면…] : 릴스에 쓰는 세로 장면을 모두 찍는다 (out/v)
cd "$(dirname "$0")"; declare -A L=([o1]=52 [o2]=48 [k1]=42 [k2]=32 [k3]=52 [g1]=44 [g2]=52 [g3]=20 [h2]=50 [s1]=50 [s2]=42 [kk1]=44 [kk2]=52 [mo1]=39 [mo2]=52 [f3]=52 [rev]=40 [faces]=52 [end]=170 [c1]=26 [d3]=26)
[ $# = 0 ] && set -- o1 g2 f3 rev faces k2 k3 s2 s1 h2 g1 kk1 kk2 mo2 mo1 o2 g3 k1 c1 d3 end
for s in "$@"; do n=${L[$s]}; for ((a=0;a<n;a+=${STEP:-26})); do b=$((a+${STEP:-26})); ((b>n)) && b=$n; echo "$s $a-$b"; done; done | xargs -P 4 -L1 sh -c 'node shoot.cjs $0 1080 1920 30 v/$0 $1 '${MS:-4}' 2>&1 | grep -v "GL Driver\|ready"' >> log_v.txt 2>&1; echo done >> log_v.txt
