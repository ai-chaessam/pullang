# 자막 얹기: 네 묶음으로 나눠 함께
cd "$(dirname "$0")"; seq 0 60 1910 | xargs -P 4 -I{} sh -c 'node comp.cjs hd 1920 1080 fin {}-$(({}+60))' > fin.log 2>&1; echo done >> fin.log
