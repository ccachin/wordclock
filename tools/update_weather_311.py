"""Update only the weather and version text on the existing public homepage."""
from pathlib import Path
import argparse

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('--apply', action='store_true', help='Write changes after verifying every target')
a = p.parse_args()
f = Path(__file__).resolve().parent.parent / 'index.html'
original = f.read_bytes()
text = original.decode('utf-8')
replacements = [('Animations météo · version 3.10.0', 'Météo locale · version 3.11.0'), ('Conditions actuelles ou prévisions à environ une heure.', 'Ville, conditions actuelles et prévisions sur quatre jours à l’accueil.'), ('Désactivez la météo pour retrouver votre ambiance habituelle.', 'Consultez la météo même sans modifier votre ambiance lumineuse.'), ('Dans la prochaine version, vos personnalisations seront sauvegardées automatiquement.', 'Vos personnalisations sont sauvegardées automatiquement.'), ('Avec la 3.10.0, les modifications', 'Les modifications'), ('La version 3.10.0 propose sept ambiances à prévisualiser, avec réglage de la zone et du mélange.', 'Choisissez votre ville en une action. Consultez quatre jours de prévisions et prévisualisez sept ambiances, avec réglage de la zone et du mélange.'), ('releases/tag/v3.9.0">Version stable 3.10.0', 'releases/tag/v3.11.0">Version stable 3.11.0')]
for old, new in replacements:
    if text.count(old) == 1:
        text = text.replace(old, new, 1)
    elif text.count(old) == 0 and text.count(new) == 1:
        continue
    else:
        raise SystemExit('Unexpected homepage text: ' + old + '. No changes written.')
if a.apply:
    f.write_bytes(text.encode('utf-8'))
    print('Homepage updated; other content preserved.')
else:
    print('All homepage targets verified. Run again with --apply.')
