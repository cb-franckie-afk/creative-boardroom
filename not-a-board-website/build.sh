#!/usr/bin/env sh
# Bundles the source stylesheets and scripts into one file each, in the order they
# must load. Run after editing any file in css/ or js/:   sh build.sh
# No dependencies: plain POSIX shell. The source files stay the place to edit.
set -e
cd "$(dirname "$0")"

CSS="variables reset typography layout components responsive motion"
JS="navigation interactions motion main"

{
  echo "/* NOT.A.BOARD — bundled by build.sh. Do not edit: edit css/<part>.css and rebuild. */"
  for f in $CSS; do echo; echo "/* ---- css/$f.css ---- */"; cat "css/$f.css"; done
} > css/site.css

{
  echo "/* NOT.A.BOARD — bundled by build.sh. Do not edit: edit js/<part>.js and rebuild. */"
  for f in $JS; do echo; echo "/* ---- js/$f.js ---- */"; cat "js/$f.js"; done
} > js/site.js

echo "Built css/site.css ($(wc -c < css/site.css) bytes) and js/site.js ($(wc -c < js/site.js) bytes)"
