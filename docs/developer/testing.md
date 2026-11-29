# Tests et qualification

[Retour](README.md)

Tests sans appareil ni clé officielle :

```bash
npm ci --prefix tools
python -m pip install cryptography
python tools/validate.py --source-only
pio run -e d1
```

GitHub Actions lance ces contrôles sans signer ni publier. Les tests C++ nécessitent g++ ou clang++ ; les tests JS nécessitent Node. En mode source seul, leur absence est une erreur. Les tests RSA génèrent une clé temporaire distincte de la clé officielle.

Pour une release signée déjà construite : `python tools/validate.py --release dist/3.8.3-dev`. Pour l’appareil correspondant : `python tools/validate.py --release dist/3.8.3-dev --host http://wordclock.local --repeat 50 --require-weather` (météo activée et valide). Le test exerce quatre chargements web simultanés et les API, sans modifier les réglages. Ne pas confondre minimum échantillonné et minimum absolu.

Référence 3.8.3-dev : 50/50 cycles sans météo et 50/50 avec météo. Le propriétaire rapporte aussi une nuit de fonctionnement suivie de tests concluants. La campagne instrumentée de 24 h n’a pas été effectuée. L’exception antérieure et les interruptions physiques restent des limites non résolues. Les scripts de sessions, interruptions et tests négatifs doivent être examinés avant utilisation sur appareil ; certains requièrent une image signée et/ou le mot de passe et modifient l’état de staging. Ne pas lancer automatiquement en CI.
