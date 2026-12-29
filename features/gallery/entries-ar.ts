import type { GalleryEntry } from './data.ts';

/** Arabic type and calligraphy examples, each linked to its credited source. */
export const ENTRIES_AR: readonly GalleryEntry[] = [
  {
    id: 'ar-amiri-naskh', title: 'Amiri: a Naskh text face', arabicTitle: 'أميري', category: 'arabic-traditions', direction: 'horizontal', script: 'ar', level: 'Beginner', tags: ['Naskh', 'text', 'traditional'],
    why: 'Amiri follows the proportions of Naskh book typography; strong baseline rhythm and familiar forms support sustained reading.', creditName: 'Khaled Hosny', sourceName: 'Google Fonts · Amiri', sourceUrl: 'https://fonts.google.com/specimen/Amiri', domain: 'fonts.google.com', year: 2011, fontId: 'Amiri', weight: 400, sampleText: 'بسم الله الرحمن الرحيم', surface: 'paper',
  },
  {
    id: 'ar-noto-naskh', title: 'Noto Naskh Arabic', arabicTitle: 'نوتو نسخ عربي', category: 'specimen', direction: 'horizontal', script: 'ar', level: 'Beginner', tags: ['Naskh', 'text', 'multilingual'],
    why: 'A moderate stroke contrast and open counters preserve clear word shapes in dense multilingual text.', creditName: 'Google Noto project', sourceName: 'Google Fonts · Noto Naskh Arabic', sourceUrl: 'https://fonts.google.com/specimen/Noto+Naskh+Arabic', domain: 'fonts.google.com', fontId: 'Noto Naskh Arabic', weight: 600, sampleText: 'العلم نور والجهل ظلام', surface: 'paper',
  },
  {
    id: 'ar-noto-kufi', title: 'Noto Kufi Arabic', arabicTitle: 'نوتو كوفي عربي', category: 'specimen', direction: 'horizontal', script: 'ar', level: 'Beginner', tags: ['Kufi', 'geometric', 'sans'],
    why: 'Square shoulders and restrained curves give the Kufi inspired forms a steady, architectural texture.', creditName: 'Google Noto project', sourceName: 'Google Fonts · Noto Kufi Arabic', sourceUrl: 'https://fonts.google.com/specimen/Noto+Kufi+Arabic', domain: 'fonts.google.com', fontId: 'Noto Kufi Arabic', weight: 600, sampleText: 'الخط العربي فن وهوية', surface: 'ink',
  },
  {
    id: 'ar-reem-kufi', title: 'Reem Kufi display', arabicTitle: 'ريم كوفي', category: 'poster', direction: 'angled', script: 'ar', level: 'Intermediate', tags: ['Kufi', 'display', 'geometric'],
    why: 'A modular Kufi skeleton gives a short headline graphic weight while retaining distinct Arabic joins.', creditName: 'Khaled Hosny', sourceName: 'Google Fonts · Reem Kufi', sourceUrl: 'https://fonts.google.com/specimen/Reem+Kufi', domain: 'fonts.google.com', fontId: 'Reem Kufi', weight: 700, sampleText: 'حروف تصنع المعنى', surface: 'accent',
  },
  {
    id: 'ar-aref-ruqaa', title: 'Aref Ruqaa', arabicTitle: 'عارف رقعة', category: 'arabic-traditions', direction: 'angled', script: 'ar', level: 'Intermediate', tags: ['Ruqah', 'handwritten', 'display'],
    why: 'The compact, sloping forms evoke quick Ruqʿah handwriting and make a short phrase feel immediate.', creditName: 'Khaled Hosny', sourceName: 'Google Fonts · Aref Ruqaa', sourceUrl: 'https://fonts.google.com/specimen/Aref+Ruqaa', domain: 'fonts.google.com', fontId: 'Aref Ruqaa', weight: 700, sampleText: 'صباح الخير', surface: 'ochre',
  },
  {
    id: 'ar-cairo', title: 'Cairo: contemporary Arabic sans', arabicTitle: 'القاهرة', category: 'signage', direction: 'horizontal', script: 'ar', level: 'Beginner', tags: ['modern', 'sans', 'wayfinding'],
    why: 'Broad proportions and open forms preserve legibility when labels need to work quickly at a distance.', creditName: 'Mohamed Gaber', sourceName: 'Google Fonts · Cairo', sourceUrl: 'https://fonts.google.com/specimen/Cairo', domain: 'fonts.google.com', fontId: 'Cairo', weight: 700, sampleText: 'المكتبة من هنا', surface: 'ink',
  },
  {
    id: 'ar-ibm-plex', title: 'IBM Plex Sans Arabic', arabicTitle: 'آي بي إم بلكس', category: 'web', direction: 'horizontal', script: 'ar', level: 'Intermediate', tags: ['modern', 'sans', 'interface'],
    why: 'Humanist curves temper the engineered structure, helping interface labels and paragraphs share one consistent voice.', creditName: 'Library of Congress, International Collections', sourceName: 'Library of Congress · 4 Corners of the World', sourceUrl: 'https://blogs.loc.gov/international-collections/2024/12/world-arabic-language-day-celebration/', domain: 'blogs.loc.gov', year: 2024, fontId: 'Noto Kufi Arabic', weight: 600, sampleText: 'تصميم واضح لكل شاشة', surface: 'paper',
  },
  {
    id: 'ar-rakkas', title: 'Rakkas display lettering', arabicTitle: 'رقّاص', category: 'poster', direction: 'radial', script: 'ar', level: 'Intermediate', tags: ['display', 'decorative', 'modern'],
    why: 'Expressive, calligraphic terminals make a few large words carry the visual energy without needing extra ornament.', creditName: 'Amr S. Kamel', sourceName: 'Google Fonts · Rakkas', sourceUrl: 'https://fonts.google.com/specimen/Rakkas', domain: 'fonts.google.com', fontId: 'Rakkas', weight: 400, sampleText: 'ليلة من الحكايات', surface: 'accent',
  },
  {
    id: 'ar-idris-naskh', title: '29LT Idris Naskh system', arabicTitle: 'إدريس', category: 'specimen', direction: 'horizontal', script: 'ar', level: 'Expert', tags: ['Naskh', 'type system', 'variable'],
    why: 'Variable weight, contrast, and extension axes let a Naskh structure move from readable text to expressive display setting.', creditName: 'Pascal Zoghbi with Toshi Omagari', sourceName: '29LT Blog', sourceUrl: 'https://blog.29lt.com/2024/11/26/29lt-idris/', domain: 'blog.29lt.com', year: 2024, fontId: 'Amiri', weight: 700, sampleText: 'من هون لهونيك للبيت', surface: 'ochre',
  },
  {
    id: 'ar-ada-ruqah', title: '29LT Ada Ruqʿah type system', arabicTitle: 'أدا', category: 'arabic-traditions', direction: 'angled', script: 'ar', level: 'Expert', tags: ['Ruqah', 'type system', 'display'],
    why: 'The lifted and broken baseline, clipped details, and compact counters translate quick Ruqʿah writing into a deliberate display system.', creditName: 'Pascal Zoghbi; engineering by Toshi Omagari', sourceName: '29LT Blog', sourceUrl: 'https://blog.29lt.com/2023/02/28/29lt-ada-ruqah-fonts/', domain: 'blog.29lt.com', year: 2023, fontId: 'Aref Ruqaa', weight: 700, sampleText: 'خط سريع واضح', surface: 'accent',
  },
  {
    id: 'ar-bukra-kufi', title: '29LT Bukra geometric Kufi', arabicTitle: 'بكرا', category: 'signage', direction: 'vertical', script: 'ar', level: 'Intermediate', tags: ['Kufi', 'geometric', 'signage'],
    why: 'Geometric construction and a broad weight range let the Arabic and Latin voices align across signage and identity work.', creditName: 'Pascal Zoghbi', sourceName: '29LT Blog', sourceUrl: 'https://blog.29lt.com/2017/06/07/29lt-bukra-type-family/', domain: 'blog.29lt.com', year: 2017, fontId: 'Noto Kufi Arabic', weight: 700, sampleText: 'بكرا أجمل', surface: 'ink',
  },
  {
    id: 'ar-massira-handwriting', title: '29LT Massira spontaneous writing', arabicTitle: 'مسيرة', category: 'calligraphy', direction: 'cut-up', script: 'ar', level: 'Expert', tags: ['Ruqah', 'handwriting', 'experimental'],
    why: 'Pen, correction fluid, lipstick, and spray inspired variants bring the irregular pace of public handwriting into type.', creditName: 'Pascal Zoghbi', sourceName: '29LT Blog', sourceUrl: 'https://blog.29lt.com/2013/01/16/29lt-massira-type-project/', domain: 'blog.29lt.com', year: 2013, fontId: 'Aref Ruqaa', weight: 400, sampleText: 'صوت الشارع', surface: 'ochre',
  },
  {
    id: 'ar-greta-naskh', title: 'Greta Arabic newspaper Naskh', arabicTitle: 'غريتا', category: 'editorial', direction: 'horizontal', script: 'ar', level: 'Expert', tags: ['Naskh', 'newspaper', 'editorial'],
    why: 'Generous counters, compact extenders, and three grades per weight control the colour of dense newspaper columns.', creditName: 'Kristyan Sarkis', sourceName: 'Typotheque', sourceUrl: 'https://www.typotheque.com/blog/greta-arabic-newspaper-font', domain: 'typotheque.com', year: 2012, fontId: 'Noto Naskh Arabic', weight: 400, sampleText: 'أخبار اليوم من العالم', surface: 'paper',
  },
  {
    id: 'ar-harir-naskh', title: 'Harir Naskh optical sizes', arabicTitle: 'حرير', category: 'specimen', direction: 'horizontal', script: 'ar', level: 'Expert', tags: ['Naskh', 'optical size', 'text'],
    why: 'Caption, text, and display cuts adjust contrast, dot spacing, and counters to the scale at which the reader sees them.', creditName: 'Bahman Eslami; Latin companion by Peter Biľak', sourceName: 'Typotheque', sourceUrl: 'https://www.typotheque.com/blog/harir-a-modern-arabic-typeface-in-three-optical-sizes', domain: 'typotheque.com', year: 2013, fontId: 'Amiri', weight: 400, sampleText: 'تتسع الحروف للمعنى', surface: 'paper',
  },
  {
    id: 'ar-thuraya-diwani', title: 'Thuraya: Diwani inspired type', arabicTitle: 'ثريا', category: 'calligraphy', direction: 'radial', script: 'ar', level: 'Expert', tags: ['Diwani', 'calligraphic', 'swash'],
    why: 'Diwani’s dense curves and ornamental connections become a controlled display voice through contextual calligraphic features.', creditName: 'Kristyan Sarkis', sourceName: 'Typotheque', sourceUrl: 'https://www.typotheque.com/articles/arabic-calligraphy-and-type-design', domain: 'typotheque.com', year: 2011, fontId: 'Rakkas', weight: 400, sampleText: 'يا ليل يا عين', surface: 'accent',
  },
  {
    id: 'ar-nassim-editorial', title: 'Nassim Arabic multilingual text', arabicTitle: 'نسيم', category: 'editorial', direction: 'horizontal', script: 'ar', level: 'Expert', tags: ['Naskh', 'multilingual', 'editorial'],
    why: 'Balanced Arabic and Latin rhythm supports multilingual editorial pages while contextual alternates keep Arabic word texture even.', creditName: 'Titus Nemeth', sourceName: 'Rosetta Type Foundry', sourceUrl: 'https://rosettatype.com/Nassim', domain: 'rosettatype.com', year: 2007, fontId: 'Noto Naskh Arabic', weight: 600, sampleText: 'المعرفة تجمعنا', surface: 'paper',
  },
  {
    id: 'ar-marlik-modern', title: 'Marlik contemporary Arabic', arabicTitle: 'مارليك', category: 'specimen', direction: 'horizontal', script: 'ar', level: 'Intermediate', tags: ['modern', 'low contrast', 'text'],
    why: 'Low contrast modernist forms retain conventional Arabic proportions, creating a useful balance between neutral tone and familiar reading.', creditName: 'Borna Izadpanah; Arabic art direction by Fiona Ross', sourceName: 'Rosetta Type Foundry', sourceUrl: 'https://rosettatype.com/Marlik', domain: 'rosettatype.com', year: 2018, fontId: 'IBM Plex Sans Arabic', weight: 600, sampleText: 'لغة للمستقبل', surface: 'ink',
  },
  {
    id: 'ar-adapter-modern', title: 'Adapter Arabic modernist system', arabicTitle: 'أدابتر', category: 'web', direction: 'negative', script: 'ar', level: 'Expert', tags: ['modern', 'multilingual', 'variable'],
    why: 'A shared system of Arabic and Latin forms allows multilingual layouts to keep coherent proportions across text and display sizes.', creditName: 'Borna Izadpanah', sourceName: 'Rosetta Type Foundry', sourceUrl: 'https://rosettatype.com/AdapterArabic', domain: 'rosettatype.com', year: 2019, fontId: 'Cairo', weight: 700, sampleText: 'حروف تتكيف', surface: 'accent',
  },
  {
    id: 'ar-loc-kufi-quran', title: 'Qur’anic verses in plaited eastern Kufic', arabicTitle: 'آيات قرآنية بالكوفي', category: 'arabic-traditions', direction: 'horizontal', script: 'ar', level: 'Expert', tags: ['Kufi', 'manuscript', 'illumination'],
    why: 'Interlaced verticals turn the Kufic line into an ornamental band while the letter stems preserve its underlying grid.', creditName: 'Unidentified calligrapher; Library of Congress collection', sourceName: 'Library of Congress · 4 Corners of the World', sourceUrl: 'https://blogs.loc.gov/international-collections/2024/12/world-arabic-language-day-celebration/', domain: 'blogs.loc.gov', year: 1500, fontId: 'Noto Kufi Arabic', weight: 700, sampleText: 'بسم الله الرحمن الرحيم', surface: 'ochre',
  },
  {
    id: 'ar-loc-kufi-fragment', title: 'Passage from the Koran in Kufic', arabicTitle: 'مقطع من القرآن بالكوفي', category: 'calligraphy', direction: 'horizontal', script: 'ar', level: 'Intermediate', tags: ['Kufi', 'Quran', 'manuscript'],
    why: 'The early angular script sets a measured pace through repeated upright strokes and a strong horizontal writing line.', creditName: 'Unidentified calligrapher; Kirkor Minassian Collection', sourceName: 'Library of Congress · 4 Corners of the World', sourceUrl: 'https://blogs.loc.gov/international-collections/2024/12/world-arabic-language-day-celebration/', domain: 'blogs.loc.gov', year: 900, fontId: 'Noto Kufi Arabic', weight: 600, sampleText: 'القرآن الكريم', surface: 'paper',
  },
  {
    id: 'ar-dad-ibm-plex', title: 'IBM Plex Arabic award entry', arabicTitle: 'بلكس العربي', category: 'web', direction: 'horizontal', script: 'ar', level: 'Expert', tags: ['modern', 'sans', 'multilingual'],
    why: 'The Arabic family translates calligraphic conventions into an engineered contemporary system, balancing humanist curves with a disciplined structure.', creditName: 'IBM Design with Bold Monday; Arabic design by Nadine Chahine', sourceName: 'D&AD Awards Archive', sourceUrl: 'https://www.dandad.org/work/d-ad-awards-archive/ibm-plex-arabic', domain: 'dandad.org', year: 2020, fontId: 'IBM Plex Sans Arabic', weight: 400, sampleText: 'والله يحب المحسنين', surface: 'ochre',
  },
  {
    id: 'ar-bovand-interview', title: 'Arabic type design: Shaqa Bovand', arabicTitle: 'تصميم الحرف العربي المعاصر', category: 'specimen', direction: 'vertical', script: 'ar', level: 'Intermediate', tags: ['modern', 'type design', 'calligraphy'],
    why: 'Bovand describes contemporary Arabic type design as a meeting of authentic calligraphic structure and present-day use; connected forms shape its distinct rhythm.', creditName: 'Shaqa Bovand, interviewed by Tommy Taylor', sourceName: 'Creative Bloq', sourceUrl: 'https://www.creativebloq.com/professional-development/creative-careers/every-curve-and-shape-is-a-choice-not-decoration-shaqa-bovand-on-the-art-of-arabic-type-design', domain: 'creativebloq.com', fontId: 'Amiri', weight: 700, sampleText: 'بركة وسلام', surface: 'ink',
  },
  {
    id: 'ar-granshan-29lt', title: '29LT multilingual Arabic type practice', arabicTitle: 'تصميم عربي متعدد اللغات', category: 'specimen', direction: 'horizontal', script: 'ar', level: 'Expert', tags: ['modern', 'multilingual', 'type design'],
    why: 'The foundry overview connects modern Arabic type practice with multilingual design, showing how contemporary families build from script-specific expertise.', creditName: '29LT Type Foundry', sourceName: 'Granshan · Supporting Foundries', sourceUrl: 'https://granshan.com/supporting-foundries/29lt', domain: 'granshan.com', fontId: 'Noto Naskh Arabic', weight: 400, sampleText: 'الحمد لله الذي فضلنا', surface: 'paper',
  },
  {
    id: 'ar-bm-thuluth-bowl', title: 'Brass bowl with Thuluth inscription', arabicTitle: 'وعاء نحاسي بخط الثلث', category: 'calligraphy', direction: 'radial', script: 'ar', level: 'Expert', tags: ['Thuluth', 'inscription', 'metalwork'],
    why: 'The circular inscription follows the bowl’s rim; changing letter height and flow lets the text occupy a radial path.', creditName: 'Unidentified maker; British Museum collection', sourceName: 'British Museum · Islamic Gallery', sourceUrl: 'https://islamicworld.britishmuseum.org/collection/RRM13488', domain: 'britishmuseum.org', fontId: 'Rakkas', weight: 400, sampleText: 'العزة لله', surface: 'ochre',
  },
  {
    id: 'ar-loc-calligraphy', title: 'Arabic calligraphy in the Library of Congress collections', arabicTitle: 'نماذج من الخط العربي', category: 'calligraphy', direction: 'mirrored', script: 'ar', level: 'Intermediate', tags: ['modern', 'sans', 'multiscript'],
    why: 'The collection presents multiple script traditions side by side, making the shift from angular Kufic to flowing Naskh visible through form and rhythm.', creditName: 'Library of Congress, International Collections', sourceName: 'Library of Congress · 4 Corners of the World', sourceUrl: 'https://blogs.loc.gov/international-collections/2024/12/world-arabic-language-day-celebration/', domain: 'blogs.loc.gov', year: 2024, fontId: 'Noto Kufi Arabic', weight: 400, sampleText: 'التقنية للجميع', surface: 'paper',
  },
  {
    id: 'ar-tdc-idris', title: '29LT Idris Flat + Sharp', arabicTitle: 'إدريس المسطح والحاد', category: 'specimen', direction: 'negative', script: 'ar', level: 'Expert', tags: ['Naskh', 'variable', 'type design'],
    why: 'The flat and sharp variants adjust contrast and extension around one Naskh structure, offering contrast without breaking family unity.', creditName: '29LT', sourceName: 'Type Directors Club', sourceUrl: 'https://tdc.org/winner/29lt-idris-flat-sharp/', domain: 'tdc.org', year: 2025, fontId: 'Amiri', weight: 700, sampleText: 'حروف متوازنة', surface: 'ink',
  },
];
