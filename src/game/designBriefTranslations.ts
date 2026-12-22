export interface LocalizedDesignSection {
  title: string;
  items: { label: string; value: string }[];
}

export const DESIGN_BRIEF_LOCALE_PACKS: Record<string, LocalizedDesignSection[]> = {
  hi: [
    {
      title: '1. खेल के नियंत्रण और प्रतिक्रिया',
      items: [
        {
          label: 'चलना और निशाना',
          value: 'चलने के लिए WASD या तीर कुंजी · माउस कर्सर से निशाना (मोबाइल पर बायाँ टच जॉयस्टिक)',
        },
        {
          label: 'स्वचालित फायर और लालटेन प्रहार',
          value: 'शत्रु के पास जाते ही सामने से स्वचालित फायर: कमज़ोर शत्रु पर 2, कवचधारी व बॉस पर 3–5 गोलियाँ छूटती हैं।',
        },
        {
          label: 'डैश और डैश-क्रिट',
          value: 'सुरक्षित डैश के लिए Shift, राइट क्लिक या K दबाएँ। डैश के तुरंत बाद प्रहार करने से शत्रु की ढाल टूट जाती है!',
        },
        {
          label: 'ढाल और पद्म-विस्फोट',
          value: 'ढाल रक्षा के लिए F (या C) दबाएँ, और 100% ऊर्जा होने पर E (या Q) से पद्म-विस्फोट चलाएँ।',
        },
        {
          label: '2 खिलाड़ी मित्र युद्ध',
          value: 'दोनों खिलाड़ी विपरीत छोर से लड़ते हैं: P1 बायाँ (WASD + Space/F + LShift + E), P2 दायाँ (तीर + Enter/K + RShift + L) या दोहरे टच पैड।',
        },
      ],
    },
    {
      title: '2. अनंत स्तर और 1,00,000-स्तरीय कठिनाई',
      items: [
        {
          label: '1,00,000-स्तरीय खतरे की श्रेणियाँ',
          value: 'स्तर 1 (1–1 लाख): सामान्य · स्तर 2 (1,00,001–2 लाख): दुःस्वप्न · स्तर 3 (2,00,001–3 लाख): नरक · हर +1 लाख पर रसातल, प्रलय और शून्य युग खुलते हैं।',
        },
        {
          label: 'क्रमिक अनलॉक और ऑटो-सेव',
          value: 'हर अभियान लेवल 1 से शुरू होता है। एक चरण जीतने पर अगला लेवल (N + 1) खुलता है और प्रगति अपने-आप सुरक्षित रहती है।',
        },
        {
          label: 'महा-बॉस अध्याय',
          value: 'हर 10, 25, 50 और 100वें लेवल पर महा-असुर से मुकाबला — उच्च स्तरों में तेज़ लेज़र और घनी गोलीबारी होती है।',
        },
        {
          label: 'लेवल पूरा करने का तरीका',
          value: 'सभी शत्रु लहरों को हराएँ, उपचार के लिए पीतल के दीप-स्तंभ जलाएँ, और चमकते द्वार में प्रवेश करें।',
        },
        {
          label: 'पावर-अप और रिलीक',
          value: 'लड़ाई में शील्ड बूस्ट, रैपिड फायर, मैग्नेट, शॉकवेव और ओवरचार्ज उठाएँ, और हर 10 लेवल पर स्थायी रिलीक खोलें।',
        },
      ],
    },
    {
      title: '3. शत्रु के प्रकार और रणनीति',
      items: [
        {
          label: 'तेज़ शिकारी और छाया-जुगनू',
          value: 'ये तेज़ी से पीछा करते हैं। लाल चमक देखते ही झपट्टे से ठीक पहले बगल में डैश करें।',
        },
        {
          label: 'लक्ष्यवेधी छाया और काँटा-प्रहरी',
          value: 'लक्ष्यवेधी आसमानी चमक के बाद आगे गोली छोड़ता है — तेज़ी से मुड़ें या प्रहार से गोले वापस मोड़ दें।',
        },
        {
          label: 'ढाल-रक्षक और द्विखंड छाया',
          value: 'ढाल-रक्षक के पीछे डैश करें या डैश-क्रिट/पद्म-विस्फोट से ढाल तोड़ें; द्विखंड छाया के फटने पर पीछे हटें।',
        },
        {
          label: 'माया-वैद्य और महा-असुर',
          value: 'हरी उपचार तरंग से पहले माया-वैद्य को हराएँ। बॉस के लेज़र, डैश रेखा और गोलों के चक्र पर नज़र रखें।',
        },
        {
          label: 'विशाल दानव और टाइटन (हर 2 लेवल में)',
          value: 'हर 2 लेवल पर विशाल दैत्य, महा-तोपची और लौह-टाइटन संख्या, सेहत और शक्ति में बढ़ते जाते हैं।',
        },
      ],
    },
  ],

  ja: [
    {
      title: '1. 操作方法とレスポンス',
      items: [
        {
          label: '移動と照準',
          value: 'WASDまたは矢印キーで移動 · マウスカーソルで照準（スマホは左タッチジョイスティック）',
        },
        {
          label: '自動射撃とランタン攻撃',
          value: '敵に近づくと自動で前方射撃。弱い敵には2発、重装甲・大型・ボスには3〜5発の拡散弾を放ちます。',
        },
        {
          label: 'ダッシュとダッシュクリティカル',
          value: 'Shift・右クリック・Kで無敵ダッシュ。ダッシュ直後の攻撃は敵の盾を砕くクリティカルになります！',
        },
        {
          label: 'シールドと蓮華パルス',
          value: 'F（またはC）でシールドガード発動、霊力100%でE（またはQ）を押すと全方位の蓮華パルスを放ちます。',
        },
        {
          label: '2Pフレンド対戦',
          value: '中庭の両端から対戦：P1左はWASD+Space/F+LShift+E、P2右は矢印+Enter/K+RShift+L（または左右タッチパッド）。',
        },
      ],
    },
    {
      title: '2. 無限10万階層システム',
      items: [
        {
          label: '10万レベルごとの危険階層',
          value: '階層1（1〜10万）：標準 · 階層2（10万1〜20万）：悪夢 · 階層3（20万1〜30万）：地獄 · 10万ごとに深淵・天変・虚無が開放。',
        },
        {
          label: '順次アンロック＆自動保存',
          value: 'どの挑戦もレベル1から始まり、クリアするごとに次のステージ（N+1）が開放され自動保存されます。',
        },
        {
          label: 'メガボス戦',
          value: '10・25・50・100レベルごとに多段階のメガボスが出現し、高階層では複数レーザーや弾幕が激化します。',
        },
        {
          label: 'クリア条件',
          value: 'すべての敵ウェーブを倒し、燭台を灯して回復してから光る脱出ポータルに入りましょう。',
        },
        {
          label: 'パワーアップと遺物',
          value: '戦闘中にシールド・連射・マグネット・衝撃波・過充電を拾い、10レベルごとに永続遺物を獲得します。',
        },
      ],
    },
    {
      title: '3. 敵の特徴と攻略対策',
      items: [
        {
          label: 'ファスト・チェイサー＆ウィスプ',
          value: '素早く距離を詰めてきます。紅色の予兆が見えたら突進直前に横へダッシュしましょう。',
        },
        {
          label: 'スナイプ・シャドウ＆キャスター',
          value: 'スナイパーは水色の光で移動先を狙います。鋭く切り返すかランタン攻撃で弾を反射しましょう。',
        },
        {
          label: 'シールド＆スプリッター',
          value: '盾持ちは背後にダッシュするかパルスで破壊。分裂型は倒した瞬間に一歩引いて小型を対処しましょう。',
        },
        {
          label: 'ヒーラー＆メガボス',
          value: '緑の回復波を出す前にヒーラーを優先撃破。ボスのレーザー線と突進予兆に注意して回避しましょう。',
        },
        {
          label: '巨漢＆タイタン（2レベルごと）',
          value: '2レベルごとにヘビー・ブルート、ジャイアント・シューター、アーマード・タイタンがサイズ・数・HPともに強化されます。',
        },
      ],
    },
  ],

  ar: [
    {
      title: '1. عناصر التحكم والاستجابة',
      items: [
        {
          label: 'التحرك والتصويب',
          value: 'WASD أو مفاتيح الأسهم للحركة · التصويب بالماوس (أو عصا التحكم اللمسية يساراً على الجوال)',
        },
        {
          label: 'الإطلاق التلقائي وضربة الفانوس',
          value: 'اقترب من الأعداء للإطلاق التلقائي: 2 قذيفة للأعداء الضعفاء وتزداد إلى 3–5 للعمالقة والزعماء.',
        },
        {
          label: 'الاندفاع وضربة الداش الحاسمة',
          value: 'اضغط Shift أو الزر الأيمن أو K للاندفاع الآمن. الضرب بعد الاندفاع يحطم درع العدو فوراً!',
        },
        {
          label: 'الدرع ونبضة الروح',
          value: 'اضغط F (أو C) لتفعيل الدرع، وعند اكتمال طاقة الروح 100% اضغط E (أو Q) لإطلاق نبضة اللوتس.',
        },
        {
          label: 'معركة الصديق (لاعبان)',
          value: 'من طرفي الساحة: اللاعب 1 يساراً (WASD + Space/F + LShift + E) واللاعب 2 يميناً (الأسهم + Enter/K + RShift + L).',
        },
      ],
    },
    {
      title: '2. مستويات لانهائية ورتب 100,000 مستوى',
      items: [
        {
          label: 'مراتب الخطر لكل 100,000 مستوى',
          value: 'المرتبة 1 (1–100 ألف): قياسي · المرتبة 2: كابوس · المرتبة 3: جحيم · ومع كل 100 ألف تفتح عصور الهاوية والفراغ.',
        },
        {
          label: 'الفتح المتسلسل والحفظ التلقائي',
          value: 'تبدأ الرحلة من المستوى 1، وكل فوز يفتح المستوى التالي ويحفظ تقدمك تلقائياً.',
        },
        {
          label: 'معارك الزعماء الكبار',
          value: 'واجه الزعماء متعددي المراحل كل 10 و25 و50 و100 مستوى مع ليزر متعدد وكثافة نيران أعلى.',
        },
        {
          label: 'كيفية اجتياز المستوى',
          value: 'اهزم جميع موجات الأعداء وأشعل المواقد النحاسية للشفاء ثم ادخل البوابة المضيئة.',
        },
        {
          label: 'التقويات والآثار',
          value: 'اجمع درع التعزيز والنيران السريعة والمغناطيس وموجة الصدمة، وافتح آثاراً دائمة كل 10 مستويات.',
        },
      ],
    },
    {
      title: '3. أنواع الأعداء وتكتيكات المواجهة',
      items: [
        {
          label: 'المطارد السريع وشبح الضباب',
          value: 'يتتبعانك بسرعة. راقب الوهج القرمزي واندفع جانبياً قبل الانقضاض مباشرة.',
        },
        {
          label: 'الرامي التنبؤي وقاذف الأشواك',
          value: 'يشحن هالة سماوية ويطلق أمام مسارك — غيّر اتجاهك فجأة أو اعكس المقذوفات بالضربة.',
        },
        {
          label: 'حارس الدرع والمنقسم',
          value: 'اندفع خلف المدرع أو اكسره بنبضة الروح؛ وتراجع خطوة عند انقسام العدو المنشطر.',
        },
        {
          label: 'المعالج والزعيم الأعظم',
          value: 'أوقف المعالج قبل نبضته الخضراء، وراقب خطوط الليزر والاندفاع لدى الزعيم.',
        },
        {
          label: 'العمالقة والتايتان (كل مستويين)',
          value: 'كل مستويين يزداد عدد وقوة وحجم العمالقة والمدافع والمدرعين.',
        },
      ],
    },
  ],

  es: [
    {
      title: '1. Controles y Respuesta',
      items: [
        {
          label: 'Mover y Apuntar',
          value: 'WASD o Flechas para mover · Apunta con el ratón (o joystick táctil izquierdo en móvil)',
        },
        {
          label: 'Fuego Automático y Linterna',
          value: 'Acércate para disparar automáticamente: 2 proyectiles contra débiles y hasta 3–5 contra blindados y jefes.',
        },
        {
          label: 'Dash y Crítico de Dash',
          value: 'Shift, Clic Derecho o K para Dash invulnerable. ¡Golpear tras un Dash rompe escudos al instante!',
        },
        {
          label: 'Escudo y Pulso Espiritual',
          value: 'Pulsa F (o C) para Escudo, y E (o Q) al 100% de Espíritu para desatar el Pulso Espiritual radial.',
        },
        {
          label: 'Batalla 2 Jugadores',
          value: 'En lados opuestos: J1 Izquierda (WASD + Space/F + LShift + E) y J2 Derecha (Flechas + Enter/K + RShift + L).',
        },
      ],
    },
    {
      title: '2. Niveles Infinitos y Rangos de 100,000',
      items: [
        {
          label: 'Rangos de Peligro de 100,000 Niveles',
          value: 'Rango 1 (1–100k): Estándar · Rango 2: Pesadilla · Rango 3: Infierno · Cada +100k desbloquea Abismo, Cataclismo y Vacío.',
        },
        {
          label: 'Desbloqueo Secuencial y Autoguardado',
          value: 'Cada aventura inicia en Nivel 1. Superar un nivel desbloquea el siguiente (N + 1) y se guarda automáticamente.',
        },
        {
          label: 'Hitos de Megajefe',
          value: 'Enfrenta Megajefes multifase cada 10, 25, 50 y 100 niveles con láseres múltiples en rangos altos.',
        },
        {
          label: 'Cómo Superar un Nivel',
          value: 'Derrota todas las oleadas, enciende los braseros para curarte y entra al portal luminoso.',
        },
        {
          label: 'Mejoras y Reliquias',
          value: 'Recoge Escudo, Fuego Rápido, Imán, Onda de Choque y Sobrecarga, y desbloquea Reliquias cada 10 niveles.',
        },
      ],
    },
    {
      title: '3. Tipos de Enemigos y Tácticas',
      items: [
        {
          label: 'Perseguidor Veloz y Fuego Sombrío',
          value: 'Te persiguen rápido. Vigila su destello carmesí y haz Dash lateral antes del impacto.',
        },
        {
          label: 'Tirador Predictivo y Lanzaespinas',
          value: 'Anticipan tu ruta tras una carga cian: corta hacia el lado contrario o desvía sus orbes.',
        },
        {
          label: 'Defensor Escudado y Divisor',
          value: 'Rodea al escudado con Dash o usa Pulso; retrocede al eliminar a un Divisor.',
        },
        {
          label: 'Sanador y Megajefe',
          value: 'Elimina al Sanador antes de su pulso verde y esquiva las líneas láser y cargas del jefe.',
        },
        {
          label: 'Gigantes y Titanes (Cada 2 Niveles)',
          value: 'Cada 2 niveles crecen en tamaño, vida y potencia los Brutos, Cañones y Titanes.',
        },
      ],
    },
  ],

  fr: [
    {
      title: '1. Contrôles & Réactivité',
      items: [
        {
          label: 'Déplacement & Visée',
          value: 'WASD ou Flèches pour bouger · Visez à la souris (ou joystick tactile gauche sur mobile)',
        },
        {
          label: 'Tir Auto & Frappe de Lanterne',
          value: 'Approchez-vous pour tirer automatiquement : 2 projectiles sur les faibles, jusqu’à 3–5 sur les blindés et boss.',
        },
        {
          label: 'Dash & Dash-Crit',
          value: 'Shift, Clic Droit ou K pour esquiver. Frapper juste après un Dash brise les boucliers !',
        },
        {
          label: 'Bouclier & Impulsion Spirituelle',
          value: 'F (ou C) active la Garde du Bouclier ; E (ou Q) à 100 % d’Esprit libère l’Impulsion Spirituelle.',
        },
        {
          label: 'Combat 2 Joueurs',
          value: 'Côtés opposés : J1 Gauche (WASD + Espace/F + LShift + E) et J2 Droite (Flèches + Entrée/K + RShift + L).',
        },
      ],
    },
    {
      title: '2. Paliers Infinis par 100 000 Niveaux',
      items: [
        {
          label: 'Paliers de Danger de 100 000 Niveaux',
          value: 'Palier 1 (1–100k) : Standard · Palier 2 : Cauchemar · Palier 3 : Enfer · Tous les 100k : Abysse, Cataclysme & Néant.',
        },
        {
          label: 'Déblocage Séquentiel & Sauvegarde Auto',
          value: 'Chaque partie commence au Niveau 1, débloque le niveau suivant (N + 1) et sauvegarde automatiquement.',
        },
        {
          label: 'Boss Majeurs',
          value: 'Affrontez des Méga-Boss tous les 10, 25, 50 et 100 niveaux avec des lasers multiples.',
        },
        {
          label: 'Terminer un Niveau',
          value: 'Éliminez toutes les vagues, allumez les braseros pour vous soigner et entrez dans le portail.',
        },
        {
          label: 'Bonus & Reliques',
          value: 'Ramassez Bouclier, Tir Rapide, Aimant, Onde de Choc, Surcharge et débloquez des Reliques tous les 10 niveaux.',
        },
      ],
    },
    {
      title: '3. Types d’Ennemis & Contre-Tactiques',
      items: [
        {
          label: 'Traqueur & Feu-Follet',
          value: 'Fonce sur vous rapidement. Guettez l’éclat cramoisi et faites un Dash latéral.',
        },
        {
          label: 'Tireur Prédictif & Lanceur',
          value: 'Charge une lueur cyan avant de viser devant vous : virez vite ou renvoyez les orbes.',
        },
        {
          label: 'Défenseur Bouclier & Diviseur',
          value: 'Contournez le bouclier par Dash ou Impulsion ; reculez quand le Diviseur éclate.',
        },
        {
          label: 'Guérisseur & Méga-Boss',
          value: 'Éliminez d’abord le Guérisseur et esquivez les lasers et charges du Boss.',
        },
        {
          label: 'Géants & Titans (Tous les 2 Niveaux)',
          value: 'Tous les 2 niveaux, Colosse, Canon Géant et Titan gagnent en taille, PV et puissance.',
        },
      ],
    },
  ],

  'zh-CN': [
    {
      title: '1. 操作控制与响应',
      items: [
        {
          label: '移动与瞄准',
          value: '使用 WASD 或方向键移动 · 鼠标光标瞄准（手机端使用左侧触控摇杆）',
        },
        {
          label: '自动射击与圣灯挥击',
          value: '靠近敌人自动发射弹幕：普通敌人 2 发，重甲、巨型或首领目标提升至 3–5 发散射。',
        },
        {
          label: '冲刺与冲刺暴击',
          value: '按 Shift、右键或 K 进行无敌冲刺。冲刺后立刻挥击可触发破盾暴击！',
        },
        {
          label: '护盾与莲华脉冲',
          value: '按 F（或 C）开启护盾格挡，灵力满 100% 时按 E（或 Q）释放范围莲华脉冲。',
        },
        {
          label: '双人同屏对战',
          value: '左右两端出生对决：P1 左侧（WASD + Space/F + LShift + E），P2 右侧（方向键 + Enter/K + RShift + L）。',
        },
      ],
    },
    {
      title: '2. 无尽关卡与十万级危险阶级',
      items: [
        {
          label: '十万重天危险阶级',
          value: '1阶（1–10万）：标准 · 2阶：噩梦 · 3阶：地狱 · 每增加10万解锁深渊、灾变与虚空纪元。',
        },
        {
          label: '顺序解锁与自动存档',
          value: '每次挑战从第1关开始，通关解锁下一关（N+1）并自动保存进度。',
        },
        {
          label: '超级首领里程碑',
          value: '每 10、25、50、100 关迎战多阶段魔王，高阶级中激光与弹幕更加密集。',
        },
        {
          label: '通关方式',
          value: '消灭全部波次敌人，点燃火盆回血，然后步入发光传送门。',
        },
        {
          label: '强化道具与圣物',
          value: '战斗中拾取护盾、连射、磁铁、冲击波与过载，每10关解锁永久圣物。',
        },
      ],
    },
    {
      title: '3. 敌人类型与应对策略',
      items: [
        {
          label: '疾风猎手与暗影萤火',
          value: '高速紧逼，看见深红蓄力闪光时立刻向侧面冲刺躲避。',
        },
        {
          label: '预判射手与棘刺卫士',
          value: '青色闪光会预判你的路径，急转弯或用圣灯挥击反弹法球。',
        },
        {
          label: '盾牌守卫与裂影行者',
          value: '冲刺绕后或用脉冲破盾；击杀裂影行者时后退一步躲避分裂小怪。',
        },
        {
          label: '暗影医者与暗影魔王',
          value: '优先打断医者的绿色治疗环；留心魔王的激光线、冲撞和弹幕。',
        },
        {
          label: '巨兽与泰坦（每2关强化）',
          value: '每过2关，重装巨兽、巨型炮台与钢铁泰坦在体型、数量和血量上全面升级。',
        },
      ],
    },
  ],

  'zh-TW': [
    {
      title: '1. 操作控制與響應',
      items: [
        {
          label: '移動與瞄準',
          value: '使用 WASD 或方向鍵移動 · 滑鼠游標瞄準（手機端使用左側觸控搖桿）',
        },
        {
          label: '自動射擊與聖燈揮擊',
          value: '靠近敵人自動發射彈幕：普通敵人 2 發，重甲、巨型或首領目標提升至 3–5 發散射。',
        },
        {
          label: '衝刺與衝刺暴擊',
          value: '按 Shift、右鍵或 K 進行無敵衝刺。衝刺後立刻揮擊可觸發破盾暴擊！',
        },
        {
          label: '護盾與蓮華脈衝',
          value: '按 F（或 C）開啟護盾格擋，靈力滿 100% 時按 E（或 Q）釋放範圍蓮華脈衝。',
        },
        {
          label: '雙人同屏對戰',
          value: '左右兩端出生對決：P1 左側（WASD + Space/F + LShift + E），P2 右側（方向鍵 + Enter/K + RShift + L）。',
        },
      ],
    },
    {
      title: '2. 無盡關卡與十萬級危險階級',
      items: [
        {
          label: '十萬重天危險階級',
          value: '1階（1–10萬）：標準 · 2階：噩夢 · 3階：地獄 · 每增加10萬解鎖深淵、災變與虛空紀元。',
        },
        {
          label: '順序解鎖與自動存檔',
          value: '每次挑戰從第1關開始，通關解鎖下一關（N+1）並自動保存進度。',
        },
        {
          label: '超級首領里程碑',
          value: '每 10、25、50、100 關迎戰多階段魔王，高階級中雷射與彈幕更加密集。',
        },
        {
          label: '通關方式',
          value: '消滅全部波次敵人，點燃火盆回血，然後步入發光傳送門。',
        },
        {
          label: '強化道具與聖物',
          value: '戰鬥中拾取護盾、連射、磁鐵、衝擊波與過載，每10關解鎖永久聖物。',
        },
      ],
    },
    {
      title: '3. 敵人類型與應對策略',
      items: [
        {
          label: '疾風獵手與暗影螢火',
          value: '高速緊逼，看見深紅蓄力閃光時立刻向側面衝刺躲避。',
        },
        {
          label: '預判射手與棘刺衛士',
          value: '青色閃光會預判你的路徑，急轉彎或用聖燈揮擊反彈法球。',
        },
        {
          label: '盾牌守衛與裂影行者',
          value: '衝刺繞後或用脈衝破盾；擊殺裂影行者時後退一步躲避分裂小怪。',
        },
        {
          label: '暗影醫者與暗影魔王',
          value: '優先打斷醫者的綠色治療環；留心魔王的雷射線、衝撞與彈幕。',
        },
        {
          label: '巨獸與泰坦（每2關強化）',
          value: '每過2關，重裝巨獸、巨型砲台與鋼鐵泰坦在體型、數量和血量上全面升級。',
        },
      ],
    },
  ],

  ru: [
    {
      title: '1. Управление и отзывчивость',
      items: [
        {
          label: 'Движение и прицел',
          value: 'WASD или стрелки для движения · Прицеливание мышью (или левый сенсорный джойстик)',
        },
        {
          label: 'Автоогонь и удар фонарём',
          value: 'Подойдите ближе для автострельбы: 2 снаряда по слабым врагам и 3–5 по бронированным и боссам.',
        },
        {
          label: 'Рывок и рывок-крит',
          value: 'Shift, ПКМ или K для рывка с неуязвимостью. Удар сразу после рывка мгновенно ломает щиты!',
        },
        {
          label: 'Щит и Импульс Духа',
          value: 'F (или C) включает защиту щитом, а E (или Q) при 100% Духа выпускает круговой Импульс.',
        },
        {
          label: 'Бой 2 игроков',
          value: 'На разных сторонах двора: И1 слева (WASD + Space/F + LShift + E), И2 справа (Стрелки + Enter/K + RShift + L).',
        },
      ],
    },
    {
      title: '2. Бесконечные уровни и эпохи по 100 000',
      items: [
        {
          label: 'Уровни опасности (по 100 000)',
          value: 'Ступень 1 (1–100к): Стандарт · Ступень 2: Кошмар · Ступень 3: Ад · Далее Бездна, Катаклизм и Пустота.',
        },
        {
          label: 'Последовательное открытие и автосохранение',
          value: 'Каждый забег открывает следующий этап (N + 1) и автоматически сохраняет прогресс.',
        },
        {
          label: 'Вехи Мега-боссов',
          value: 'Сражайтесь с многофазными Мега-боссами каждые 10, 25, 50 и 100 уровней.',
        },
        {
          label: 'Как пройти уровень',
          value: 'Уничтожьте все волны, зажгите жаровни для лечения и войдите в светящийся портал.',
        },
        {
          label: 'Усиления и реликвии',
          value: 'Собирайте Щит, Скорострельность, Магнит, Ударную волну и Перегрузку; открывайте реликвии каждые 10 уровней.',
        },
      ],
    },
    {
      title: '3. Типы врагов и тактика',
      items: [
        {
          label: 'Быстрый преследователь и Огонёк',
          value: 'При багровой вспышке делайте рывок в сторону перед самым выпадом.',
        },
        {
          label: 'Снайпер предсказания и Шипастый маг',
          value: 'Голубая вспышка бьёт на упреждение — резко меняйте курс или отражайте снаряды ударом.',
        },
        {
          label: 'Щитоносец и Делящийся',
          value: 'Обойдите щитоносца рывком; отступите при делении врага на мелкий рой.',
        },
        {
          label: 'Целитель и Мега-босс',
          value: 'Убивайте Целителя первым до зелёной волны; уклоняйтесь от лазеров и рывков босса.',
        },
        {
          label: 'Гиганты и титаны (каждые 2 уровня)',
          value: 'Каждые 2 уровня Громилы, Гигантские пушки и Титаны растут в размере, здоровье и силе.',
        },
      ],
    },
  ],

  ko: [
    {
      title: '1. 조작 및 반응성',
      items: [
        {
          label: '이동 및 조준',
          value: 'WASD 또는 방향키로 이동 · 마우스 커서로 조준 (모바일은 왼쪽 터치 조이스틱)',
        },
        {
          label: '자동 사격 및 등불 타격',
          value: '적에게 다가가면 전방 자동 사격: 일반 적은 2발, 중장갑·거대·보스는 3~5발의 확산탄을 발사합니다.',
        },
        {
          label: '대시 및 대시 치명타',
          value: 'Shift, 우클릭 또는 K로 무적 대시! 대시 직후 공격하면 적의 방패를 즉시 부수는 치명타가 발동합니다.',
        },
        {
          label: '방패 가드 및 영혼 펄스',
          value: 'F(또는 C)로 방패를 켜고, 영혼 100%일 때 E(또는 Q)로 전방위 영혼 펄스를 방출하세요.',
        },
        {
          label: '2인 친구 대전',
          value: '양쪽 끝에서 대결: P1 왼쪽(WASD + Space/F + LShift + E), P2 오른쪽(방향키 + Enter/K + RShift + L).',
        },
      ],
    },
    {
      title: '2. 무한 100,000레벨 난이도 단계',
      items: [
        {
          label: '100,000레벨 위험 등급',
          value: '1단계(1~10만): 표준 · 2단계: 악몽 · 3단계: 지옥 · +10만마다 심연, 대격변, 공허 시대가 열립니다.',
        },
        {
          label: '순차 해금 및 자동 저장',
          value: '레벨 1부터 시작해 클리어할 때마다 다음 스테이지(N+1)가 열리고 진행도가 자동 저장됩니다.',
        },
        {
          label: '메가 보스전',
          value: '10, 25, 50, 100레벨마다 다중 레이저와 탄막을 구사하는 메가 보스가 등장합니다.',
        },
        {
          label: '스테이지 클리어 방법',
          value: '모든 웨이브의 적을 처치하고 화로를 밝혀 체력을 회복한 뒤 빛나는 출구 포탈로 들어가세요.',
        },
        {
          label: '파워업 및 유물',
          value: '방패, 연사, 자석, 충격파, 과부하를 획득하고 10레벨마다 영구 유물을 해금하세요.',
        },
      ],
    },
    {
      title: '3. 적 유형 및 대응 전략',
      items: [
        {
          label: '고속 추적자 및 도깨비불',
          value: '붉은 충전 빛이 보이면 돌진 직전 옆으로 대시하여 피하세요.',
        },
        {
          label: '예측 저격수 및 가시 투척수',
          value: '청록색 빛으로 이동 경로를 예측해 쏩니다. 급선회하거나 타격으로 탄을 반사하세요.',
        },
        {
          label: '방패 수호자 및 분열 그림자',
          value: '대시로 방패 뒤를 노리거나 펄스로 깨세요. 분열 적이 터질 때는 뒤로 물러나세요.',
        },
        {
          label: '치유사 및 메가 보스',
          value: '초록 치유 파동 전에 치유사를 먼저 처치하고, 보스의 레이저·돌진선을 피해 대시하세요.',
        },
        {
          label: '거수 및 타이탄 (2레벨마다)',
          value: '2레벨마다 헤비 브루트, 자이언트 슈터, 아머드 타이탄의 크기와 체력, 위력이 증가합니다.',
        },
      ],
    },
  ],

  de: [
    {
      title: '1. Steuerung & Reaktion',
      items: [
        {
          label: 'Bewegen & Zielen',
          value: 'WASD oder Pfeiltasten zum Bewegen · Mit Maus zielen (oder linker Touch-Joystick)',
        },
        {
          label: 'Autofeuern & Laternenschlag',
          value: 'Bei Annäherung automatisches Feuer: 2 Geschosse gegen schwache Gegner, 3–5 gegen Gepanzerte & Bosse.',
        },
        {
          label: 'Dash & Dash-Krit',
          value: 'Shift, Rechtsklick oder K für Dash. Ein Schlag direkt nach dem Dash zerbricht Schilde!',
        },
        {
          label: 'Schild & Geisterpuls',
          value: 'F (oder C) aktiviert die Schildwache; E (oder Q) entfesselt bei 100 % Geist den Geisterpuls.',
        },
        {
          label: '2P-Freundeskampf',
          value: 'Gegenüberliegende Seiten: P1 Links (WASD + Space/F + LShift + E), P2 Rechts (Pfeile + Enter/K + RShift + L).',
        },
      ],
    },
    {
      title: '2. Endlose 100.000-Level-Stufen',
      items: [
        {
          label: '100.000-Level-Gefahrenstufen',
          value: 'Stufe 1 (1–100k): Standard · Stufe 2: Albtraum · Stufe 3: Hölle · Danach Abgrund, Kataklysmus & Leere.',
        },
        {
          label: 'Fortschritt & Auto-Speichern',
          value: 'Jeder Sieg schaltet das nächste Level (N + 1) frei und speichert automatisch.',
        },
        {
          label: 'Megaboss-Meilensteine',
          value: 'Alle 10, 25, 50 und 100 Level warten mehrphasige Megabosse mit Laserfächern.',
        },
        {
          label: 'Level abschließen',
          value: 'Besiege alle Wellen, entzünde Kohlenbecken zur Heilung und betritt das Portal.',
        },
        {
          label: 'Power-Ups & Relikte',
          value: 'Sammle Schild, Schnellfeuer, Magnet, Schockwelle & Überladung; schalte alle 10 Level Relikte frei.',
        },
      ],
    },
    {
      title: '3. Gegnertypen & Kontertaktiken',
      items: [
        {
          label: 'Schnelljäger & Irrlicht',
          value: 'Bei rotem Aufleuchten seitlich vor dem Sprung wegdashen.',
        },
        {
          label: 'Vorausschau-Schütze & Dornenwerfer',
          value: 'Bei cyanfarbener Ladung scharf abbiegen oder Geschosse mit dem Schlag reflektieren.',
        },
        {
          label: 'Schildwächter & Spalter',
          value: 'Hinter Schilde dashen; beim Besiegen von Spaltern kurz zurückweichen.',
        },
        {
          label: 'Heiler & Megaboss',
          value: 'Heiler vor der grünen Welle ausschalten; Laser- und Sprintlinien des Bosses ausweichen.',
        },
        {
          label: 'Kolosse & Titanen (Alle 2 Level)',
          value: 'Alle 2 Level steigen Größe, Anzahl, LP und Feuerkraft von Kolossen, Kanonieren & Titanen.',
        },
      ],
    },
  ],

  pt: [
    {
      title: '1. Controles e Resposta',
      items: [
        {
          label: 'Mover e Mirar',
          value: 'WASD ou Setas para mover · Mire com o mouse (ou joystick tátil esquerdo no celular)',
        },
        {
          label: 'Tiro Automático e Golpe de Lanterna',
          value: 'Aproxime-se para atirar automaticamente: 2 projéteis nos fracos e até 3–5 em blindados e chefes.',
        },
        {
          label: 'Dash e Dash-Crítico',
          value: 'Shift, Botão Direito ou K para Dash. Golpear logo após o Dash quebra escudos!',
        },
        {
          label: 'Escudo e Pulso Espiritual',
          value: 'Pressione F (ou C) para Escudo, e E (ou Q) com 100% de Espírito para liberar o Pulso Espiritual.',
        },
        {
          label: 'Batalha 2 Jogadores',
          value: 'Lados opostos: J1 Esquerda (WASD + Espaço/F + LShift + E) e J2 Direita (Setas + Enter/K + RShift + L).',
        },
      ],
    },
    {
      title: '2. Níveis Infinitos e Patamares de 100.000',
      items: [
        {
          label: 'Níveis de Perigo de 100.000',
          value: 'Nível 1 (1–100k): Padrão · Nível 2: Pesadelo · Nível 3: Inferno · A cada 100k: Abismo, Cataclismo e Vazio.',
        },
        {
          label: 'Desbloqueio Sequencial e Autosalvamento',
          value: 'Vencer um nível desbloqueia o próximo (N + 1) e salva automaticamente.',
        },
        {
          label: 'Marcos de Megachefe',
          value: 'Enfrente Megachefes multifase a cada 10, 25, 50 e 100 níveis.',
        },
        {
          label: 'Como Vencer um Nível',
          value: 'Limpe todas as ondas, acenda os braseiros para curar e entre no portal.',
        },
        {
          label: 'Poderes e Relíquias',
          value: 'Colete Escudo, Tiro Rápido, Ímã, Onda de Choque e Sobrecarga; desbloqueie Relíquias a cada 10 níveis.',
        },
      ],
    },
    {
      title: '3. Tipos de Inimigos e Táticas',
      items: [
        {
          label: 'Perseguidor e Fogo-Fátuo',
          value: 'Observe o brilho carmesim e dê Dash lateral antes da investida.',
        },
        {
          label: 'Preditivo e Lançador',
          value: 'Mude de direção ao ver a carga ciano ou rebata orbes com o golpe.',
        },
        {
          label: 'Escudado e Divisor',
          value: 'Passe o escudo com Dash ou use Pulso; recue quando o Divisor estourar.',
        },
        {
          label: 'Curandeiro e Megachefe',
          value: 'Derrote o Curandeiro antes da onda verde e desvie dos lasers e investidas do chefe.',
        },
        {
          label: 'Gigantes e Titãs (A cada 2 Níveis)',
          value: 'A cada 2 níveis, Brutos, Canhões e Titãs aumentam em tamanho, vida e poder.',
        },
      ],
    },
  ],

  ur: [
    {
      title: '1. کنٹرولز اور فوری ردعمل',
      items: [
        {
          label: 'چلنا اور نشانہ',
          value: 'حرکت کے لیے WASD یا تیر بٹن · ماؤس سے نشانہ (موبائل پر بایاں ٹچ جوائے اسٹک)',
        },
        {
          label: 'خودکار فائر اور لالٹین وار',
          value: 'دشمن کے قریب آنے پر خودکار فائر: کمزور دشمن پر 2 اور مضبوط/باس پر 3–5 گولیاں چلتی ہیں۔',
        },
        {
          label: 'ڈیش اور ڈیش-کرٹ',
          value: 'محفوظ ڈیش کے لیے Shift، رائٹ کلک یا K دبائیں۔ ڈیش کے فوراً بعد وار کرنے سے ڈھال ٹوٹ جاتی ہے!',
        },
        {
          label: 'ڈھال اور روحانی دھماکہ',
          value: 'ڈھال کے لیے F (یا C) دبائیں، اور 100% توانائی پر E (یا Q) سے روحانی دھماکہ چلائیں۔',
        },
        {
          label: '2 کھلاڑی دوستی مقابلہ',
          value: 'مخالف اطراف سے جنگ: P1 بائیں (WASD + Space/F + LShift + E)، P2 دائیں (تیر + Enter/K + RShift + L)۔',
        },
      ],
    },
    {
      title: '2. لامتناہی لیولز اور 1,00,000 درجے',
      items: [
        {
          label: '1,00,000 لیول کے خطرے کے درجات',
          value: 'درجہ 1 (1–1 لاکھ): عام · درجہ 2: ڈراؤنا خواب · درجہ 3: جہنم · ہر +1 لاکھ پر نئے مشکل ادوار کھلتے ہیں۔',
        },
        {
          label: 'ترتیب وار انلاک اور آٹو سیو',
          value: 'ہر مہم لیول 1 سے شروع ہوتی ہے، جیتنے پر اگلا لیول کھلتا اور محفوظ ہو جاتا ہے۔',
        },
        {
          label: 'میگا باس مقابلے',
          value: 'ہر 10، 25، 50 اور 100 لیول پر کثیر مرحلہ میگا باس سے مقابلہ ہوتا ہے۔',
        },
        {
          label: 'لیول مکمل کرنے کا طریقہ',
          value: 'تمام لہریں صاف کریں، شفا کے لیے چراغ روشن کریں اور چمکتے دروازے میں داخل ہوں۔',
        },
        {
          label: 'پاور اپس اور ریلکس',
          value: 'شیلڈ، تیز فائر، مقناطیس، شاک ویو اور اوورچارج اٹھائیں اور ہر 10 لیول پر ریلکس کھولیں۔',
        },
      ],
    },
    {
      title: '3. دشمن کی اقسام اور حکمت عملی',
      items: [
        {
          label: 'تیز شکاری اور سایہ جگنو',
          value: 'سرخ چمک دیکھتے ہی جھپٹے سے پہلے پہلو میں ڈیش کریں۔',
        },
        {
          label: 'نشانہ باز اور کانٹا محافظ',
          value: 'آسمانی چمک پر فوراً رخ بدلیں یا گولے وار سے واپس موڑ دیں۔',
        },
        {
          label: 'ڈھال محافظ اور دو حصوں والا سایہ',
          value: 'ڈھال کے پیچھے ڈیش کریں اور تقسیم ہونے والے دشمن پر ایک قدم پیچھے ہٹیں۔',
        },
        {
          label: 'معالج اور میگا باس',
          value: 'سبز شفا کی لہر سے پہلے معالج کو ختم کریں اور باس کے لیزر سے بچیں۔',
        },
        {
          label: 'دیو اور ٹائٹن (ہر 2 لیول پر)',
          value: 'ہر 2 لیول پر دیو، عظیم توپچی اور ٹائٹن تعداد اور طاقت میں بڑھتے ہیں۔',
        },
      ],
    },
  ],
};
