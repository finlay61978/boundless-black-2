#!/bin/sh
# Joins the page, the engine and the page script into public/index.html
cd "$(dirname "$0")/src" && { cat head.part; echo '<script type="text/plain" id="core-src">'; cat core.js items.js code.js; echo '</script>'; echo; echo '<script>'; cat native.js; echo '</script>'; cat main.js; cat cup.js; echo '</body>'; echo '</html>'; } > ../public/index.html
