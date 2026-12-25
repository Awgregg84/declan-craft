#!/bin/bash
# joins the parts of a12.js and builds the page (only while it is being made)
D=$(cd "$(dirname "$0")/.." && pwd); cat $(ls $D/parts12/*.js) > $D/src/a12.js && for f in $D/src/a12.js; do node --check $f || exit 1; done; node $D/build.mjs | tail -1
