# 릴스 7에 쓰는 진짜 플레이를 찍는다: tools/trailer 에서 bash seven/rec.sh 이름
C='"kind":"cat","hue":9'; D='"dash":[3050,5200,8000,11000,15000,19000,23000,27000,31000,35000]'
case $1 in
ask) node seven/play.cjs kart 2-2-2 out/pl/ask "{$C,\"seed\":51,\"from\":\"think\",\"skip\":300,\"a\":22,\"n\":14,\"qs\":[{\"q\":\"7 × 8 = ?\",\"why\":\"7 × 8 = 56\",\"c\":[\"54\",\"56\",\"63\",\"48\"],\"a\":1}]}";;
yes) node seven/play.cjs kart 2-2-2 out/pl/yes "{$C,\"seed\":51,\"from\":\"reveal\",\"skip\":1100,\"n\":36,\"qs\":[{\"q\":\"7 × 8 = ?\",\"why\":\"7 × 8 = 56\",\"c\":[\"54\",\"56\",\"63\",\"48\"],\"a\":1}]}";;
race*) node seven/play.cjs kart 2-2-2 out/pl/$1 "{$C,\"seed\":${1#race},\"back\":14,\"boost\":3150,\"skip\":3300,\"n\":84,\"log\":1,\"css\":\"#big,#mini{display:none!important}\"}";;
hide) node seven/play.cjs hide 2-2-2 out/pl/hide "{$C,\"seed\":2,\"house\":324998,\"skip\":10150,\"n\":58,\"css\":\"#big{display:none!important}\",\"hs\":{\"x\":1.2,\"z\":1.6,\"k\":7,\"g\":[1.2,-4.9],\"from\":[-2.2,1.6],\"at\":10200,\"m\":330,\"go\":300,\"zoom\":1.62}}";;
octo) node seven/play.cjs octo 6-k-1 out/pl/octo "{$C,\"seed\":5,\"skip\":14300,\"n\":54,\"css\":\"#big{display:none!important}\"}";;
snow) node seven/play.cjs snow 6-c2-3 out/pl/snow "{$C,\"seed\":5,\"skip\":4900,\"n\":48,\"css\":\"#big{display:none!important}\"}";;
gulp) node seven/play.cjs gulp 5-e-1 out/pl/gulp2 "{$C,\"seed\":6,\"fat\":420,\"skip\":3600,\"n\":52,\"css\":\"#big,#tops{display:none!important}\"}";;
moon) node seven/play.cjs moon 5-a1-2 out/pl/moon11 "{$C,\"seed\":9,\"skip\":5700,\"n\":52,\"css\":\"#big,#globe{display:none!important}\"}";;
tv) node seven/play.cjs kart 2-2-2 out/pl/tv "{$C,\"seed\":71,\"skip\":3600,\"n\":30,\"w\":1000,\"h\":566,\"d\":1,\"back\":14,\"boost\":3150,\"css\":\"#stick,.acts,#kBoost,#kDrift,#kItem,#big,#card,#place{display:none!important}\"}";;
pad) node seven/play.cjs kart 2-2-2 out/pl/pad "{$C,$D,\"seed\":51,\"skip\":8250,\"n\":64,\"w\":1000,\"h\":700,\"d\":1.3}";;
esac
