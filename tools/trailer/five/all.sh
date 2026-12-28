# 세트 장면 모두 본촬영 (1080x1920). 24장씩 나눠 동시에
cd "$(dirname "$0")"; : > all.log; { for x in ask:24 wall:97 qr:61 rep:181 lib:85; do s=${x%:*}; n=${x#*:}; for ((a=0;a<n;a+=24)); do b=$((a+24)); [ $b -gt $n ] && b=$n; echo "$s 1080 1920 five/$s $a-$b"; done; done; } | xargs -P4 -L1 node set.cjs >> all.log 2>&1; echo done >> all.log
