# 몇 장만 작게 합쳐서 본다: bash peek.sh 장,장,… (넷으로 나눠서)
cd "$(dirname "$0")"; rm -rf ../out/pk; python3 -c "
import sys; l=sys.argv[1].split(','); n=4; print('\n'.join(','.join(l[i::n]) for i in range(n) if l[i::n]))" $1 | xargs -P4 -L1 timeout 55 node mix.cjs ${2:-360} pk 2>&1 | grep -v "장 "; python3 ../sheet.py ../out/pk ../out/look.jpg ${2:-360} ${3:-8}
