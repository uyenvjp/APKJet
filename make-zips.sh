#!/bin/bash
set -eu
(cd dist/licenses && zip -q -9 notices.zip ./*.txt)
zip -q -9 -r dist/licenses/code.zip games README.md check.mjs check-apk.mjs make-zips.sh runtime-patches dist/*.html dist/*.js dist/main.css dist/arm/*.js dist/arm/disk.json dist/libs/fflate.js dist/licenses/*.txt
