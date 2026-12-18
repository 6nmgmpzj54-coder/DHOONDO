# Dhoondu 3D

`js/dhoondu3d.js` is built from `dhoondu3d.src.js` (three.js r187 bundled in):

    npm i three@0.187.0 esbuild
    npx esbuild dhoondu3d.src.js --bundle --minify --format=iife --target=es2019 --legal-comments=none --outfile=../../js/dhoondu3d.js
