@echo off
title Linux KMA Personal Server
echo Dang khoi dong server tai http://localhost:8080 ...
start "" http://localhost:8080
python -m http.server 8080
