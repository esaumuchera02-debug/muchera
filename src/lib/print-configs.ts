import { bulkCalculatorRates } from "./service-prices";
const bulkBindings = Object.values(bulkCalculatorRates.bindings).map(binding => binding.name);
export type PrintOption = { label: string; values: string[] };
export type PrintConfig = { highlights: string[]; description: string; options: PrintOption[]; presets: number[]; unit: string; binding?: string[]; laminate?: string; simple?: boolean; customSize?: boolean };
export const printConfigs: Record<string, PrintConfig> = {
  "bulk-printing": {
    "highlights": [
      "Black & white or full-colour runs",
      "Single or double-sided",
      "Students, offices, churches and schools"
    ],
    "description": "High-volume printing for notes, assignments, past papers, reports, manuals and office documents \u2014 handled in one visit.",
    "options": [],
    "presets": [
      200,
      250,
      500,
      1000
    ],
    "unit": "pages",
    "binding": bulkBindings
  },
  "stickers-labels": {
    "highlights": [
      "Any shape and size \u2014 price depends on size and finishing",
      "Water-resistant options for bottles"
    ],
    "description": "Custom-cut stickers and product labels in any shape and size, including water-resistant bottle labels.",
    "options": [
      {
        "label": "Type",
        "values": [
          "Stickers",
          "Product labels",
          "Water bottle labels"
        ]
      },
      {
        "label": "Finishing",
        "values": [
          "Matte",
          "Gloss",
          "Water-resistant",
          "Not sure \u2014 advise me"
        ]
      }
    ],
    "presets": [
      50,
      100,
      250,
      500,
      1000
    ],
    "unit": "pieces",
    "customSize": true
  },
  "corporate-branding": {
    "highlights": [
      "Consistent branding across materials",
      "Graphic design available"
    ],
    "description": "Branded materials that keep your business consistent and recognisable.",
    "options": [
      {
        "label": "Item",
        "values": [
          "Branded stationery",
          "Business cards",
          "Letterheads & envelopes",
          "Other branded materials"
        ]
      }
    ],
    "presets": [
      50,
      100,
      250,
      500
    ],
    "unit": "pieces"
  },
  "brochures": {
    "highlights": [
      "Folded brochures",
      "We can design it for you"
    ],
    "description": "Clear, professional folded brochures that carry your message.",
    "options": [
      {
        "label": "Print colour",
        "values": [
          "Colour",
          "Black & white"
        ]
      }
    ],
    "presets": [
      50,
      100,
      250,
      500
    ],
    "unit": "brochures"
  },
  "flyer-printing": {
    "highlights": [
      "Events, promotions and announcements",
      "We can design it for you"
    ],
    "description": "Eye-catching flyers and posters for events, promotions, churches and announcements.",
    "options": [
      {
        "label": "Type",
        "values": [
          "Flyers",
          "Posters"
        ]
      },
      {
        "label": "Size",
        "values": [
          "A5",
          "A4",
          "A3"
        ]
      },
      {
        "label": "Paper",
        "values": [
          "Standard paper",
          "Gloss paper"
        ]
      },
      {
        "label": "Print colour",
        "values": [
          "Colour",
          "Black & white"
        ]
      }
    ],
    "presets": [
      50,
      100,
      250,
      500,
      1000
    ],
    "unit": "pieces"
  },
  "letterheads": {
    "highlights": [
      "Your logo and contact details",
      "Matches your envelopes and cards"
    ],
    "description": "Professional letterheads that make every letter, invoice and quotation look official.",
    "options": [
      {
        "label": "Paper",
        "values": [
          "Standard printing paper",
          "Quality paper"
        ]
      },
      {
        "label": "Print colour",
        "values": [
          "Colour",
          "Black & white"
        ]
      }
    ],
    "presets": [
      25,
      50,
      100,
      250,
      500
    ],
    "unit": "letterheads"
  },
  "certificates": {
    "highlights": [
      "Individual names on each certificate",
      "School, event and award designs"
    ],
    "description": "Certificates for schools, workshops, churches, events and awards \u2014 printed with names ready to present.",
    "options": [
      {
        "label": "Paper",
        "values": [
          "Quality card stock",
          "Standard printing paper"
        ]
      },
      {
        "label": "Finish",
        "values": [
          "Matte",
          "Gloss"
        ]
      }
    ],
    "presets": [
      1,
      10,
      25,
      50,
      100
    ],
    "unit": "certificates",
    "laminate": "A4"
  },
  "envelopes": {
    "highlights": [
      "Your logo and address",
      "Matches your letterheads and cards"
    ],
    "description": "Branded envelopes printed with your logo, address and contact details.",
    "options": [
      {
        "label": "Size",
        "values": [
          "DL (letter)",
          "C5 (A5)",
          "C4 (A4)"
        ]
      },
      {
        "label": "Print colour",
        "values": [
          "Colour",
          "Black & white"
        ]
      }
    ],
    "presets": [
      25,
      50,
      100,
      250,
      500
    ],
    "unit": "envelopes"
  },
  "business-card-printing": {
    "highlights": [
      "Quality card stock",
      "Single or double-sided",
      "We can design it for you"
    ],
    "description": "Sharp, professional business cards on quality card stock that leave a lasting impression.",
    "options": [
      {
        "label": "Print sides",
        "values": [
          "Single-sided",
          "Double-sided"
        ]
      },
      {
        "label": "Paper",
        "values": [
          "Quality card stock"
        ]
      },
      {
        "label": "Finish",
        "values": [
          "Matte",
          "Gloss"
        ]
      }
    ],
    "presets": [
      50,
      100,
      200,
      500,
      1000
    ],
    "unit": "cards"
  },
  "lamination": {
    "highlights": [
      "ID size, A4 and A3",
      "Lamination only \u2014 printing charged separately",
      "Bring your document or we print it first"
    ],
    "description": "Clear, durable lamination that protects certificates, IDs, documents, charts and photos. Prices are for lamination only \u2014 printing is charged separately.",
    "options": [
      {
        "label": "Size",
        "values": [
          "ID size",
          "A4",
          "A3"
        ]
      }
    ],
    "presets": [
      1,
      2,
      5,
      10,
      20
    ],
    "unit": "sheets",
    "simple": true
  },
  "photo-printing": {
    "highlights": [
      "Glossy 4 × 6, A5, A4 and A3 photo prints with clear prices",
      "Polaroid-style retro sets: KES 400 per 10 prints",
      "Outsourced photo mounting and framing available as paid add-ons"
    ],
    "description": "Glossy photo prints in 4 × 6 inch (KES 50), A5 (KES 50), A4 (KES 100) and A3 (KES 200). Choose Polaroid-style retro sets (KES 400 per 10), photo strips, wallet prints, collages or enlargements. Add outsourced photo mounting: A5 KES 400, A4 KES 600 or A3 KES 1,000. Custom mounts and non-standard framing are quoted before production; standard A4 and A3 framing are available at KES 750 and KES 1,500 respectively through an external specialist. Custom layouts and sizes are quoted before production. For colour documents, choose Document Printing.",
    "options": [
      {
        "label": "Photo format",
        "values": [
          "Standard photo print",
          "Polaroid-style print",
          "Retro photo strip",
          "Wallet-size prints",
          "Photo collage",
          "Large photo enlargement"
        ]
      },
      {
        "label": "Photo size",
        "values": ["4 × 6 inch", "A5", "A4", "A3"]
      },
      {
        "label": "Photo mounting",
        "values": ["No mounting", "A5 mount", "A4 mount", "A3 mount", "A4 frame", "A3 frame", "Custom mount (quote)", "Photo framing (custom quote)"]
      }
    ],
    "presets": [
      1,
      5,
      10,
      20,
      50
    ],
    "unit": "photos"
  },
  "a3-printing": {
    "highlights": [
      "A3 size \u2014 twice the size of A4",
      "Black & white or full colour",
      "From your PDF, image or phone file"
    ],
    "description": "Large A3 prints (twice the size of A4) for charts, drawings, timetables, notices, menus and posters.",
    "options": [
      {
        "label": "Print colour",
        "values": [
          "Black & white",
          "Colour"
        ]
      },
      {
        "label": "Print sides",
        "values": [
          "Single-sided",
          "Double-sided"
        ]
      }
    ],
    "presets": [
      1,
      5,
      10,
      25,
      50
    ],
    "unit": "pages",
    "laminate": "A3"
  },
  "document-printing": {
    "highlights": [
      "PDF, Word, images or phone files",
      "Black & white or colour",
      "Most small prints ready while you wait"
    ],
    "description": "Crisp prints for school, office and personal documents from your PDF, Word file or phone.",
    "options": [
      {
        "label": "Print colour",
        "values": [
          "Black & white",
          "Colour"
        ]
      },
      {
        "label": "Print sides",
        "values": [
          "Single-sided",
          "Double-sided"
        ]
      }
    ],
    "presets": [
      1,
      5,
      10,
      25,
      50
    ],
    "unit": "pages",
    "binding": [
      "No binding",
      "Tape binding"
    ],
    "laminate": "A4"
  },
  "photocopying": {
    "highlights": [
      "Single copies or bulk runs",
      "Black & white or colour",
      "Small jobs done while you wait"
    ],
    "description": "Quick, clean copies of documents, IDs, certificates and notes \u2014 single copies or small runs.",
    "options": [
      {
        "label": "Copy colour",
        "values": [
          "Black & white",
          "Colour"
        ]
      },
      {
        "label": "Print sides",
        "values": [
          "Single-sided",
          "Double-sided"
        ]
      }
    ],
    "presets": [
      10,
      50,
      100,
      250,
      500
    ],
    "unit": "copies"
  },
  "bulk-photocopying": {
    "highlights": [
      "Bring your original physical document to our Ngara shop",
      "Black & white or full-colour copies",
      "Single or double-sided · large runs"
    ],
    "description": "Bulk photocopying is done from your physical original. Bring the document to our Ngara shop; we inspect it, confirm the page count and copying options, then produce your copies on site.",
    "options": [],
    "presets": [
      200,
      250,
      500,
      1000
    ],
    "unit": "copies",
    "binding": bulkBindings
  }
};
