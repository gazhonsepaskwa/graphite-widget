export const examples = [
  {
    "id": "data",
    "label": "Données et graphiques",
    "widgets": [
      [
        "Chiffre clé",
        {
          "type": "metric",
          "data": {
            "label": "Tickets ouverts",
            "value": 24,
            "unit": "tickets",
            "comparison": "8 de moins qu’hier"
          }
        }
      ],
      [
        "Frise chronologique",
        {
          "type": "timeline",
          "data": {
            "title": "Lancement de l’atelier",
            "events": [
              {
                "date": "2027-03-02",
                "label": "Cadrage"
              },
              {
                "date": "2027-03-08",
                "end": "2027-03-12",
                "label": "Essais",
                "current": true
              },
              {
                "date": "2027-03-18",
                "label": "Ouverture"
              }
            ]
          }
        }
      ],
      [
        "Planning par périodes",
        {
          "type": "schedule",
          "data": {
            "title": "Refonte du site",
            "activities": [
              {
                "label": "Design",
                "start": "2027-03-01",
                "end": "2027-03-07"
              },
              {
                "label": "Développement",
                "start": "2027-03-05",
                "end": "2027-03-15"
              },
              {
                "label": "Tests",
                "start": "2027-03-12",
                "end": "2027-03-18"
              }
            ]
          }
        }
      ],
      [
        "Courbe",
        {
          "type": "line",
          "data": {
            "label": "Température (°C)",
            "points": [
              {
                "x": 8,
                "y": 12
              },
              {
                "x": 12,
                "y": 18
              },
              {
                "x": 18,
                "y": 15
              }
            ]
          }
        }
      ],
      [
        "Diagramme en barres",
        {
          "type": "chart",
          "label": "Fréquentation",
          "points": [
            [
              "Matin",
              14
            ],
            [
              "Midi",
              8
            ],
            [
              "Soir",
              19
            ]
          ]
        }
      ],
      [
        "Diagramme en secteurs",
        {
          "type": "pie",
          "data": {
            "label": "Répartition",
            "points": [
              {
                "x": "Train",
                "y": 55
              },
              {
                "x": "Vélo",
                "y": 30
              },
              {
                "x": "Marche",
                "y": 15
              }
            ]
          }
        }
      ],
      [
        "Nuage de points",
        {
          "type": "scatter",
          "data": {
            "label": "Distance selon la durée",
            "points": [
              {
                "x": 2,
                "y": 5
              },
              {
                "x": 4,
                "y": 12
              },
              {
                "x": 6,
                "y": 15
              }
            ]
          }
        }
      ],
      [
        "Cours fictif avec périodes",
        {
          "type": "stock",
          "data": {
            "name": "Atelier SA",
            "price": "12 €",
            "periods": [
              {
                "label": "Jour",
                "values": [
                  10,
                  11,
                  12
                ]
              },
              {
                "label": "Semaine",
                "values": [
                  9,
                  13,
                  12
                ]
              }
            ]
          }
        }
      ],
      [
        "Tableau comparatif",
        {
          "type": "table",
          "columns": [
            "Trajet",
            "Durée",
            "Prix"
          ],
          "rows": [
            [
              "Vélo",
              "20 min",
              "0 €"
            ],
            [
              "Bus",
              "15 min",
              "2 €"
            ]
          ]
        }
      ]
    ]
  },
  {
    "id": "people",
    "label": "Personnes et lieux",
    "widgets": [
      [
        "Fiche de profil",
        {
          "type": "profile",
          "data": {
            "name": "Grace Hopper",
            "role": "Informaticienne",
            "bio": "Pionnière de la programmation.",
            "photo": "https://raw.githubusercontent.com/matplotlib/matplotlib/main/lib/matplotlib/mpl-data/sample_data/grace_hopper.jpg"
          }
        }
      ],
      [
        "Informations sur un lieu",
        {
          "type": "place",
          "data": {
            "rating": "4,7/5",
            "reviews": "36 avis fictifs",
            "tags": [
              "Terrasse",
              "Accès vélo"
            ]
          }
        }
      ],
      [
        "Créneaux de restaurant",
        {
          "type": "reservation",
          "data": {
            "name": "La Verrière",
            "day": "Vendredi",
            "times": [
              "18:30",
              "19:15",
              "20:00"
            ]
          }
        }
      ]
    ]
  },
  {
    "id": "visuals",
    "label": "Images et dessins",
    "widgets": [
      [
        "Image légendée",
        {
          "type": "image",
          "data": {
            "images": [
              {
                "url": "https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/astronaut.png",
                "caption": "Portrait d’une astronaute"
              }
            ]
          }
        }
      ],
      [
        "Galerie d’images",
        {
          "type": "gallery",
          "data": {
            "images": [
              {
                "url": "https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/astronaut.png",
                "caption": "Portrait d’une astronaute"
              },
              {
                "url": "https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/rocket.jpg",
                "caption": "Décollage d’une fusée"
              }
            ]
          }
        }
      ],
      [
        "Comparaison avant/après",
        {
          "type": "beforeAfter",
          "data": {
            "title": "Glacier Muir, Alaska",
            "before": {
              "date": "1941",
              "caption": "La glace occupe la vallée.",
              "url": "https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/styles/full_width/public/media/images/muir1950.jpg?itok=Tol-8fKp"
            },
            "after": {
              "date": "2004",
              "caption": "Le fjord apparaît au premier plan.",
              "url": "https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/styles/full_width/public/media/images/muir2004.jpg?itok=4GC_H4dN"
            }
          }
        }
      ],
      [
        "Diagramme Mermaid",
        {
          "type": "diagram",
          "data": {
            "source": "flowchart LR\n  A[Demande] --> B{Validation}\n  B -->|Oui| C[Livraison]\n  B -->|Non| A"
          }
        }
      ],
      [
        "Dessin vectoriel",
        {
          "type": "vector",
          "data": {
            "label": "Voilier sur la mer",
            "width": 320,
            "height": 180,
            "shapes": [
              {
                "type": "rect",
                "x": 0,
                "y": 0,
                "width": 320,
                "height": 180,
                "fill": "#141414"
              },
              {
                "type": "circle",
                "cx": 258,
                "cy": 37,
                "r": 18,
                "fill": "#79ddbb"
              },
              {
                "type": "rect",
                "x": 0,
                "y": 132,
                "width": 320,
                "height": 48,
                "fill": "#454545"
              },
              {
                "type": "polygon",
                "points": "82,119 216,119 190,140 106,140",
                "fill": "#676767"
              },
              {
                "type": "line",
                "x1": 149,
                "y1": 30,
                "x2": 149,
                "y2": 119,
                "stroke": "#bcbcbc",
                "strokeWidth": 4
              },
              {
                "type": "polygon",
                "points": "144,35 144,111 86,111",
                "fill": "#fff"
              },
              {
                "type": "polygon",
                "points": "155,51 155,111 198,111",
                "fill": "#79ddbb"
              }
            ]
          }
        }
      ]
    ]
  },
  {
    "id": "content",
    "label": "Contenu et composition",
    "widgets": [
      [
        "Agenda de réunion",
        {
          "type": "agenda",
          "data": {
            "title": "Réunion de lancement",
            "items": [
              {
                "topic": "Tour de table",
                "minutes": 5,
                "status": "done"
              },
              {
                "topic": "Budget",
                "minutes": 15,
                "status": "current"
              },
              {
                "topic": "Prochaines actions",
                "minutes": 10,
                "status": "upcoming"
              }
            ]
          }
        }
      ],
      [
        "Texte",
        {
          "type": "text",
          "text": "<h1>Atelier de dessin</h1>\nOuverture à <i>neuf heures</i>.\n<small>Trois places disponibles.</small>"
        }
      ],
      [
        "Liste ordonnée",
        {
          "type": "list",
          "data": {
            "items": [
              "Préparer",
              "Mesurer",
              "Comparer"
            ]
          }
        }
      ],
      [
        "Formule composée",
        {
          "type": "math",
          "data": {
            "formula": "A = \\pi r^2"
          }
        }
      ],
      [
        "Panneau composé",
        {
          "type": "panel",
          "data": {
            "title": "Collecte du matin",
            "badge": "En cours",
            "icon": "Package",
            "body": "Deux colis à préparer."
          }
        }
      ],
      [
        "HTML, CSS et JavaScript",
        {
          "type": "html",
          "data": {
            "html": "<style>body{padding:1rem}label{display:grid;gap:.45rem;font-weight:600}input{width:100%}#swatch{height:4rem;margin:.75rem 0;border-radius:.5rem;background:hsl(180 65% 45%)}output{font-variant-numeric:tabular-nums}</style>\n<label>Teinte<input id=\"hue\" type=\"range\" min=\"0\" max=\"360\" value=\"180\"></label><div id=\"swatch\"></div><output id=\"value\">180°</output>\n<script>const hue=document.querySelector('#hue');hue.oninput=()=>{document.querySelector('#swatch').style.background='hsl('+hue.value+' 65% 45%)';document.querySelector('#value').textContent=hue.value+'°'}</script>"
          }
        }
      ]
    ]
  }
];
