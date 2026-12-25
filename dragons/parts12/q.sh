#!/bin/bash
# a fair queue for everything that draws: at most four at once. q.sh <command ...>
while :; do for i in 1 2 3 4; do exec 9>/tmp/a12-slot-$i; if flock -n 9; then LP_NUM_THREADS=1 timeout 280 "$@"; exit $?; fi; exec 9>&-; done; sleep 0.4; done
