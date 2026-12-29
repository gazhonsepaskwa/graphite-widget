# Graphite Doux

Bibliothèque web autonome de 23 widgets en modules JavaScript natifs. `index.html` affiche un exemple de chaque widget avec les données de `examples.mjs`.

## Ouvrir la démo

Depuis ce dossier, le lanceur fourni démarre un serveur HTTP statique en Python.

```sh
python3 serve.py
```

Ouvrez [la démo locale](http://127.0.0.1:60500/). Les modules et cadres isolés sont servis par HTTP. Les exemples photographiques utilisent des URL HTTPS externes.

## Intégrer un widget

Copiez le dossier `lib/` à côté de votre page. Chargez sa feuille de style, créez le widget à partir de ses données, puis insérez son élément à l’endroit choisi.

```html
<link rel="stylesheet" href="./lib/graphite-widgets.css">
<div id="indicateur"></div>

<script type="module">
  import { createWidget } from './lib/graphite-widgets.mjs';

  const indicateur = createWidget({
    type: 'metric',
    data: { label: 'Tickets ouverts', value: 24 }
  });
  document.querySelector('#indicateur').append(indicateur.element);
</script>
```

`createWidget(record)` renvoie `{element, update, dispose}`. `element` est détaché à la création. Utilisez `append`, `replaceChildren` ou l’opération DOM adaptée à votre layout. Chaque instance conserve son propre état local. Pour les formats de données, consultez [les exemples](examples.mjs). Le dossier `lib/` contient aussi les ressources de rendu et leurs licences. Le widget HTML et le rendu Mermaid utilisent des cadres isolés qui font partie de la bibliothèque.

### Mettre à jour les données

Dans le même script, appelez `update()` avec les nouvelles données et le même `type`. Le chiffre passe ici de 24 à 18.

```js
indicateur.update({
  type: 'metric',
  data: { label: 'Tickets ouverts', value: 18 }
});
```

### Retirer le widget

Quand l’éditeur retire le widget du layout, appelez `dispose()` pour retirer son élément et libérer ses ressources.

```js
indicateur.dispose();
```
