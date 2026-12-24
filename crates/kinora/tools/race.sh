#!/bin/zsh
# race.sh STAGE [ROUNDS] [OPTION...]: finished videos by oc render and kinora by turns on this Mac, with the load before each run.
cd ${0:A:h}/..; s=$1 n=${2:-3}; shift $(( $# < 2 ? $# : 2 )); mkdir -p work/race; zmodload zsh/datetime
for i in {1..$n}; do
  for who in oc kinora; do
    l=$(sysctl -n vm.loadavg); t=$EPOCHREALTIME
    if [[ $who == oc ]]; then oc render $s work/race/oc.mp4 --on '' $@ > work/race/oc.log 2>&1 || tail -3 work/race/oc.log
    else ${KINORA:-target/release/kinora} $s work/race/kinora.mp4 $@ > work/race/kinora.log 2>&1 || tail -3 work/race/kinora.log; fi
    printf "%-6s %6.2f s   load %s\n" $who $((EPOCHREALTIME - t)) $l
  done
done
