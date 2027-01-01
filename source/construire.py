#!/usr/bin/env python3
"""Fabrique index.html (le jeu en ligne) : source/billes.html + moteur/moteur.js.
   python3 source/construire.py            -> index.html
   python3 source/construire.py page.html  -> écrit aussi la page de travail, sans les réglages du site"""
import re,sys,pathlib
D=pathlib.Path(__file__).resolve().parent.parent
m=(D/'moteur/moteur.js').read_text();m=m[m.index('/*DEBUT*/')+10:m.index('/*FIN*/')].strip()
s=(D/'source/billes.html').read_text();assert s.count('/*MOTEUR*/')==1;s=s.replace('/*MOTEUR*/',m)
if len(sys.argv)>1:pathlib.Path(sys.argv[1]).write_text(s)
def r(a,b,k=1):
    global s
    assert s.count(a)==k,(s.count(a),a[:80]);s=s.replace(a,b)
r('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','lib/three.min.js')
r('<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"></script>','<script src="lib/qrcode.js"></script>\n<script src="lib/mqtt.min.js"></script>\n<script src="reseau.js"></script>')
r("const LINK='https://claude.ai/artifact/QaEf2tvy2VFCL9bav1p8pN'","const LINK=location.origin+location.pathname")
r("await window.claude?.use?.('room')","await window.reseau.use('room')")
r("Le jeu en ligne ne marche pas dans cette fenêtre. Chaque joueur doit être connecté à son compte Claude et avoir été invité à cette page.","Impossible de joindre le relais du jeu. Vérifie ta connexion internet, puis recharge la page.",2)
r(" Ils doivent avoir accès à cette page.","",2)
s=re.sub(r'<meta name="claude:[^>]*>\n','',s)
i=s.index('<div id="stage"')
(D/'index.html').write_text('<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="description" content="Jeu de billes en 3D : à deux sur un téléphone ou jusqu’à cinq en ligne.">\n<meta name="theme-color" content="#c4683f">\n<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E%3Ccircle cx=\'16\' cy=\'16\' r=\'14\' fill=\'%232f7fdc\'/%3E%3Cpath d=\'M4 15q8-9 12 1t12-1q-6 10-12 2T4 15\' fill=\'%23c9ecff\'/%3E%3C/svg%3E">\n<style>body{margin:0}[hidden]{display:none!important}</style>\n'+s[:i]+'</head>\n<body>\n'+s[i:].rstrip()+'\n</body>\n</html>\n')
