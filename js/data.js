// Lightweight seed data and on-demand sharded lesson loader.

export const PRAYERS = [
  {
    id: "prayer-glory-be",
    track: "prayers",
    lesson: null,
    title: "Glory Be",
    prompt: "Glory Be to the Father",
    text: "Glory be to the Father, and to the Son, and to the Holy Spirit. As it was in the beginning, is now, and ever shall be, world without end. Amen.",
    phrases: [
      "Glory be to the Father,",
      "and to the Son,",
      "and to the Holy Spirit.",
      "As it was in the beginning,",
      "is now, and ever shall be,",
      "world without end. Amen."
    ],
    anchorIcons: [
      { phrase: "to the Father", emoji: "☀️", cue: "Father" },
      { phrase: "to the Son", emoji: "✝️", cue: "Son" },
      { phrase: "Holy Spirit", emoji: "🕊️", cue: "Holy Spirit" },
      { phrase: "in the beginning", emoji: "🌅", cue: "Beginning" },
      { phrase: "is now, and ever shall be", emoji: "⏳", cue: "Now & Ever" },
      { phrase: "world without end", emoji: "🌍", cue: "World Without End" }
    ]
  },
  {
    id: "prayer-hail-mary",
    track: "prayers",
    lesson: null,
    title: "Hail Mary",
    prompt: "The Angelic Salutation",
    text: "Hail Mary, full of grace, the Lord is with thee. Blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.",
    phrases: [
      "Hail Mary, full of grace,",
      "the Lord is with thee.",
      "Blessed art thou amongst women,",
      "and blessed is",
      "the fruit of thy womb, Jesus.",
      "Holy Mary, Mother of God,",
      "pray for us sinners,",
      "now and at the hour of our death.",
      "Amen."
    ],
    anchorIcons: [
      { phrase: "full of grace", emoji: "✨", cue: "Full of Grace" },
      { phrase: "Lord is with thee", emoji: "🕊️", cue: "Lord With Thee" },
      { phrase: "amongst women", emoji: "🌹", cue: "Blessed" },
      { phrase: "fruit of thy womb, Jesus", emoji: "👶", cue: "Jesus" },
      { phrase: "Mother of God", emoji: "👑", cue: "Mother of God" },
      { phrase: "pray for us", emoji: "🙏", cue: "Pray for Us" },
      { phrase: "hour of our death", emoji: "🕯️", cue: "Our Death" }
    ]
  },
  {
    id: "prayer-our-father",
    track: "prayers",
    lesson: null,
    title: "Our Father",
    prompt: "The Lord's Prayer",
    text: "Our Father, who art in heaven, hallowed be Thy name; Thy kingdom come; Thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.",
    phrases: [
      "Our Father, who art in heaven,",
      "hallowed be Thy name;",
      "Thy kingdom come;",
      "Thy will be done",
      "on earth as it is in heaven.",
      "Give us this day our daily bread;",
      "and forgive us our trespasses",
      "as we forgive those",
      "who trespass against us;",
      "and lead us not into temptation,",
      "but deliver us from evil. Amen."
    ],
    anchorIcons: [
      { phrase: "in heaven", emoji: "☁️", cue: "In Heaven" },
      { phrase: "Thy name", emoji: "✨", cue: "Thy Name" },
      { phrase: "Thy kingdom", emoji: "👑", cue: "Kingdom" },
      { phrase: "on earth", emoji: "🌍", cue: "On Earth" },
      { phrase: "daily bread", emoji: "🍞", cue: "Daily Bread" },
      { phrase: "forgive us", emoji: "🤝", cue: "Forgive" },
      { phrase: "deliver us from evil", emoji: "🛡️", cue: "Deliver From Evil" }
    ]
  },
  {
    id: "prayer-apostles-creed",
    track: "prayers",
    lesson: null,
    title: "The Apostles' Creed",
    prompt: "The Apostles' Creed",
    text: "I believe in God, the Father Almighty, Creator of Heaven and earth; and in Jesus Christ, His only Son, Our Lord, Who was conceived by the Holy Ghost, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died, and was buried. He descended into Hell; the third day He arose again from the dead; He ascended into Heaven, sitteth at the right hand of God, the Father Almighty; from thence He shall come to judge the living and the dead. I believe in the Holy Ghost, the holy Catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and the life everlasting. Amen.",
    phrases: [
      "I believe in God,",
      "the Father Almighty,",
      "Creator of Heaven and earth;",
      "and in Jesus Christ,",
      "His only Son, Our Lord,",
      "Who was conceived by the Holy Ghost,",
      "born of the Virgin Mary,",
      "suffered under Pontius Pilate,",
      "was crucified, died, and was buried.",
      "He descended into Hell;",
      "the third day",
      "He arose again from the dead;",
      "He ascended into Heaven,",
      "sitteth at the right hand of God,",
      "the Father Almighty;",
      "from thence He shall come",
      "to judge the living and the dead.",
      "I believe in the Holy Ghost,",
      "the holy Catholic Church,",
      "the communion of saints,",
      "the forgiveness of sins,",
      "the resurrection of the body,",
      "and the life everlasting. Amen."
    ],
    anchorIcons: [
      { phrase: "Creator of Heaven and earth", emoji: "🌍", cue: "Creator" },
      { phrase: "Jesus Christ", emoji: "✝️", cue: "Jesus Christ" },
      { phrase: "Virgin Mary", emoji: "🌹", cue: "Virgin Mary" },
      { phrase: "crucified, died, and was buried", emoji: "⚰️", cue: "Crucified & Buried" },
      { phrase: "arose again from the dead", emoji: "🌅", cue: "Arose Again" },
      { phrase: "ascended into Heaven", emoji: "☁️", cue: "Ascended" },
      { phrase: "judge the living and the dead", emoji: "⚖️", cue: "Judge" },
      { phrase: "Holy Ghost", emoji: "🕊️", cue: "Holy Ghost" },
      { phrase: "holy Catholic Church", emoji: "⛪", cue: "Catholic Church" },
      { phrase: "life everlasting", emoji: "✨", cue: "Life Everlasting" }
    ]
  },
  {
    id: "prayer-confiteor",
    track: "prayers",
    lesson: null,
    title: "The Confiteor",
    prompt: "I Confess to Almighty God",
    text: "I confess to Almighty God, to blessed Mary, ever Virgin, to blessed Michael the Archangel, to blessed John the Baptist, to the holy Apostles Peter and Paul, and to all the Saints, that I have sinned exceedingly in thought, word and deed, through my fault, through my fault, through my most grievous fault. Therefore, I beseech blessed Mary, ever Virgin, blessed Michael the Archangel, blessed John the Baptist, the holy Apostles Peter and Paul, and all the Saints, to pray to the Lord our God for me.",
    phrases: [
      "I confess to Almighty God,",
      "to blessed Mary, ever Virgin,",
      "to blessed Michael the Archangel,",
      "to blessed John the Baptist,",
      "to the holy Apostles Peter and Paul,",
      "and to all the Saints,",
      "that I have sinned exceedingly",
      "in thought, word and deed,",
      "through my fault, through my fault,",
      "through my most grievous fault.",
      "Therefore, I beseech blessed Mary, ever Virgin,",
      "blessed Michael the Archangel,",
      "blessed John the Baptist,",
      "the holy Apostles Peter and Paul,",
      "and all the Saints,",
      "to pray to the Lord our God",
      "for me."
    ],
    anchorIcons: [
      { phrase: "Almighty God", emoji: "☀️", cue: "Almighty God" },
      { phrase: "blessed Mary", emoji: "🌹", cue: "Mary" },
      { phrase: "Michael the Archangel", emoji: "⚔️", cue: "St. Michael" },
      { phrase: "John the Baptist", emoji: "💧", cue: "St. John" },
      { phrase: "Peter and Paul", emoji: "🔑", cue: "Peter & Paul" },
      { phrase: "all the Saints", emoji: "🌟", cue: "Saints" },
      { phrase: "thought, word and deed", emoji: "💭", cue: "Thought, Word, Deed" },
      { phrase: "pray to the Lord", emoji: "🙏", cue: "Pray to the Lord" }
    ]
  },
  {
    id: "prayer-act-of-faith",
    track: "prayers",
    lesson: null,
    title: "Act of Faith",
    prompt: "An Act of Faith",
    text: "O my God! I firmly believe that Thou art one God in three Divine Persons, Father, Son, and Holy Ghost; I believe that Thy Divine Son became man, and died for our sins, and that he will come to judge the living and the dead. I believe these and all the truths which the Holy Catholic Church teaches, because Thou hast revealed them, who canst neither deceive nor be deceived.",
    phrases: [
      "O my God!",
      "I firmly believe",
      "that Thou art one God",
      "in three Divine Persons,",
      "Father, Son, and Holy Ghost;",
      "I believe that Thy Divine Son",
      "became man,",
      "and died for our sins,",
      "and that he will come",
      "to judge the living and the dead.",
      "I believe these and all the truths",
      "which the Holy Catholic Church teaches,",
      "because Thou hast revealed them,",
      "who canst neither deceive nor be deceived."
    ],
    anchorIcons: [
      { phrase: "three Divine Persons", emoji: "☘️", cue: "Three Persons" },
      { phrase: "became man", emoji: "👶", cue: "Became Man" },
      { phrase: "died for our sins", emoji: "✝️", cue: "Died for Sins" },
      { phrase: "judge the living and the dead", emoji: "⚖️", cue: "Judge" },
      { phrase: "Holy Catholic Church", emoji: "⛪", cue: "Catholic Church" },
      { phrase: "neither deceive nor be deceived", emoji: "💡", cue: "Truth" }
    ]
  },
  {
    id: "prayer-act-of-hope",
    track: "prayers",
    lesson: null,
    title: "Act of Hope",
    prompt: "An Act of Hope",
    text: "O my God! Relying on Thy infinite goodness and promises, I hope to obtain pardon of my sins, the help of Thy grace, and life everlasting, through the merits of Jesus Christ, my Lord and Redeemer. Amen.",
    phrases: [
      "O my God!",
      "Relying on Thy infinite goodness and promises,",
      "I hope to obtain",
      "pardon of my sins,",
      "the help of Thy grace,",
      "and life everlasting,",
      "through the merits of Jesus Christ,",
      "my Lord and Redeemer. Amen."
    ],
    anchorIcons: [
      { phrase: "infinite goodness", emoji: "🌟", cue: "Goodness" },
      { phrase: "promises", emoji: "🌈", cue: "Promises" },
      { phrase: "pardon of my sins", emoji: "🤝", cue: "Pardon" },
      { phrase: "help of Thy grace", emoji: "🕊️", cue: "Grace" },
      { phrase: "life everlasting", emoji: "☁️", cue: "Life Everlasting" },
      { phrase: "Jesus Christ", emoji: "✝️", cue: "Jesus Christ" }
    ]
  },
  {
    id: "prayer-act-of-love",
    track: "prayers",
    lesson: null,
    title: "Act of Love",
    prompt: "An Act of Love",
    text: "O my God! I love Thee above all things, with my whole heart and soul, because Thou art all-good and worthy of all love. I love my neighbor as myself for the love of Thee. I forgive all who have injured me, and ask pardon of all whom I have injured. Amen.",
    phrases: [
      "O my God!",
      "I love Thee above all things,",
      "with my whole heart and soul,",
      "because Thou art all-good",
      "and worthy of all love.",
      "I love my neighbor as myself",
      "for the love of Thee.",
      "I forgive all who have injured me,",
      "and ask pardon",
      "of all whom I have injured. Amen."
    ],
    anchorIcons: [
      { phrase: "above all things", emoji: "👑", cue: "Above All" },
      { phrase: "whole heart and soul", emoji: "❤️", cue: "Heart & Soul" },
      { phrase: "all-good", emoji: "☀️", cue: "All-Good" },
      { phrase: "my neighbor", emoji: "🫂", cue: "Neighbor" },
      { phrase: "forgive all", emoji: "🤝", cue: "Forgive" },
      { phrase: "ask pardon", emoji: "🙏", cue: "Ask Pardon" }
    ]
  },
  {
    id: "prayer-act-of-contrition",
    track: "prayers",
    lesson: null,
    title: "Act of Contrition",
    prompt: "An Act of Contrition",
    text: "O my God! I am heartily sorry for having offended Thee, and I detest all my sins, because I dread the loss of heaven and the pains of hell, but most of all because they offend Thee, my God, who art all-good and deserving of all my love. I firmly resolve, with the help of Thy grace, to confess my sins, to do penance, and to amend my life. Amen.",
    phrases: [
      "O my God!",
      "I am heartily sorry",
      "for having offended Thee,",
      "and I detest all my sins,",
      "because I dread the loss of heaven",
      "and the pains of hell,",
      "but most of all",
      "because they offend Thee, my God,",
      "who art all-good",
      "and deserving of all my love.",
      "I firmly resolve,",
      "with the help of Thy grace,",
      "to confess my sins,",
      "to do penance,",
      "and to amend my life. Amen."
    ],
    anchorIcons: [
      { phrase: "heartily sorry", emoji: "😢", cue: "Sorry" },
      { phrase: "loss of heaven", emoji: "☁️", cue: "Heaven" },
      { phrase: "pains of hell", emoji: "🔥", cue: "Hell" },
      { phrase: "all my love", emoji: "❤️", cue: "All My Love" },
      { phrase: "help of Thy grace", emoji: "🕊️", cue: "Grace" },
      { phrase: "confess my sins", emoji: "🙏", cue: "Confess" },
      { phrase: "amend my life", emoji: "🌱", cue: "Amend Life" }
    ]
  },
  {
    id: "prayer-blessing-before-meals",
    track: "prayers",
    lesson: null,
    title: "Blessing Before Meals",
    prompt: "Grace Before Meals",
    text: "Bless us, O Lord! and these Thy gifts, which we are about to receive from Thy bounty, through Christ our Lord. Amen.",
    phrases: [
      "Bless us, O Lord!",
      "and these Thy gifts,",
      "which we are about to receive",
      "from Thy bounty,",
      "through Christ our Lord. Amen."
    ],
    anchorIcons: [
      { phrase: "Bless us", emoji: "🙏", cue: "Bless Us" },
      { phrase: "Thy gifts", emoji: "🍞", cue: "Thy Gifts" },
      { phrase: "Thy bounty", emoji: "🍇", cue: "Thy Bounty" },
      { phrase: "Christ our Lord", emoji: "✝️", cue: "Christ Our Lord" }
    ]
  },
  {
    id: "prayer-grace-after-meals",
    track: "prayers",
    lesson: null,
    title: "Grace After Meals",
    prompt: "Thanksgiving After Meals",
    text: "We give Thee thanks for all Thy benefits, O Almighty God, who livest and reignest forever, and may the souls of the faithful departed through the mercy of God, rest in peace. Amen.",
    phrases: [
      "We give Thee thanks",
      "for all Thy benefits,",
      "O Almighty God,",
      "who livest and reignest forever,",
      "and may the souls",
      "of the faithful departed",
      "through the mercy of God,",
      "rest in peace. Amen."
    ],
    anchorIcons: [
      { phrase: "give Thee thanks", emoji: "🙌", cue: "Thanks" },
      { phrase: "Almighty God", emoji: "☀️", cue: "Almighty God" },
      { phrase: "reignest forever", emoji: "👑", cue: "Reign Forever" },
      { phrase: "faithful departed", emoji: "🕯️", cue: "Departed Souls" },
      { phrase: "rest in peace", emoji: "🕊️", cue: "Rest in Peace" }
    ]
  }
];

export const CATECHISM_SOURCE_INDEX =
  "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/";

export const CATECHISM_LESSONS = [
  {
    lesson: 10,
    title: "Manner of Lay Baptism",
    slug: "baltimore-catechism-i-lesson-10-manner-of-lay-baptism",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-10-manner-of-lay-baptism/",
    file: "data/lessons/lesson-10.json",
    itemCount: 1
  },
  {
    lesson: 11,
    title: "On the End of Man",
    slug: "baltimore-catechism-i-lesson-11-on-the-end-of-man",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-11-on-the-end-of-man/",
    file: "data/lessons/lesson-11.json",
    itemCount: 8
  },
  {
    lesson: 12,
    title: "On God and His Perfections",
    slug: "baltimore-catechism-i-lesson-12-on-god-and-his-perfections",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-12-on-god-and-his-perfections/",
    file: "data/lessons/lesson-12.json",
    itemCount: 8
  },
  {
    lesson: 13,
    title: "On the Unity & Trinity of God",
    slug: "baltimore-catechism-i-lesson-13-on-the-unity-trinity-of-god",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-13-on-the-unity-trinity-of-god/",
    file: "data/lessons/lesson-13.json",
    itemCount: 8
  },
  {
    lesson: 14,
    title: "On the Angels and Our First Parents",
    slug: "baltimore-catechism-i-lesson-14-on-the-angels-and-our-first-parents",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-14-on-the-angels-and-our-first-parents/",
    file: "data/lessons/lesson-14.json",
    itemCount: 9
  },
  {
    lesson: 15,
    title: "On Sin and Its Kinds",
    slug: "baltimore-catechism-i-lesson-15-on-sin-and-its-kinds",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-15-on-sin-and-its-kinds/",
    file: "data/lessons/lesson-15.json",
    itemCount: 6
  },
  {
    lesson: 16,
    title: "On the Incarnation & Redemption",
    slug: "baltimore-catechism-i-lesson-16-on-the-incarnation-redemption",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-16-on-the-incarnation-redemption/",
    file: "data/lessons/lesson-16.json",
    itemCount: 7
  },
  {
    lesson: 17,
    title: "On Our Lord's Passion, Death, Resurrection & Ascension",
    slug: "baltimore-catechism-i-lesson-17-on-our-lords-passion-death-resurrection-ascension",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-17-on-our-lords-passion-death-resurrection-ascension/",
    file: "data/lessons/lesson-17.json",
    itemCount: 5
  },
  {
    lesson: 18,
    title: "On the Holy Ghost",
    slug: "baltimore-catechism-i-lesson-18-on-the-holy-ghost",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-18-on-the-holy-ghost/",
    file: "data/lessons/lesson-18.json",
    itemCount: 4
  },
  {
    lesson: 19,
    title: "On the Effects of the Redemption",
    slug: "baltimore-catechism-i-lesson-19-on-the-effects-of-the-redemption",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-19-on-the-effects-of-the-redemption/",
    file: "data/lessons/lesson-19.json",
    itemCount: 8
  },
  {
    lesson: 20,
    title: "On the Church",
    slug: "baltimore-catechism-i-lesson-20-on-the-church",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-20-on-the-church/",
    file: "data/lessons/lesson-20.json",
    itemCount: 6
  },
  {
    lesson: 21,
    title: "On the Sacraments in General",
    slug: "baltimore-catechism-i-lesson-21-on-the-sacraments-in-general",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-21-on-the-sacraments-in-general/",
    file: "data/lessons/lesson-21.json",
    itemCount: 5
  },
  {
    lesson: 22,
    title: "On Baptism",
    slug: "baltimore-catechism-i-lesson-22-on-baptism",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-22-on-baptism/",
    file: "data/lessons/lesson-22.json",
    itemCount: 5
  },
  {
    lesson: 23,
    title: "On Confirmation",
    slug: "baltimore-catechism-i-lesson-23-on-confirmation",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-23-on-confirmation/",
    file: "data/lessons/lesson-23.json",
    itemCount: 7
  },
  {
    lesson: 24,
    title: "On the Sacrament of Penance",
    slug: "baltimore-catechism-i-lesson-24-on-the-sacrament-of-penance",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-24-on-the-sacrament-of-penance/",
    file: "data/lessons/lesson-24.json",
    itemCount: 3
  },
  {
    lesson: 25,
    title: "On Contrition",
    slug: "baltimore-catechism-i-lesson-25-on-contrition",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-25-on-contrition/",
    file: "data/lessons/lesson-25.json",
    itemCount: 4
  },
  {
    lesson: 26,
    title: "On Confession",
    slug: "baltimore-catechism-i-lesson-26-on-confession",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-26-on-confession/",
    file: "data/lessons/lesson-26.json",
    itemCount: 6
  },
  {
    lesson: 27,
    title: "On Indulgences",
    slug: "baltimore-catechism-i-lesson-27-on-indulgences",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-27-on-indulgences/",
    file: "data/lessons/lesson-27.json",
    itemCount: 5
  },
  {
    lesson: 28,
    title: "On the Holy Eucharist",
    slug: "baltimore-catechism-i-lesson-28-on-the-holy-eucharist",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-28-on-the-holy-eucharist/",
    file: "data/lessons/lesson-28.json",
    itemCount: 4
  },
  {
    lesson: 29,
    title: "On the Ends for which the Holy Eucharist was Instituted",
    slug: "baltimore-catechism-i-lesson-29-on-the-ends-for-which-the-holy-eucharist-was-instituted",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-29-on-the-ends-for-which-the-holy-eucharist-was-instituted/",
    file: "data/lessons/lesson-29.json",
    itemCount: 4
  },
  {
    lesson: 30,
    title: "On the Sacrifice of the Mass",
    slug: "baltimore-catechism-i-lesson-30-on-the-sacrifice-of-the-mass",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-30-on-the-sacrifice-of-the-mass/",
    file: "data/lessons/lesson-30.json",
    itemCount: 4
  },
  {
    lesson: 31,
    title: "On Extreme Unction and Holy Orders",
    slug: "baltimore-catechism-i-llesson-31-on-extreme-unction-and-holy-orders",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-llesson-31-on-extreme-unction-and-holy-orders/",
    file: "data/lessons/lesson-31.json",
    itemCount: 3
  },
  {
    lesson: 32,
    title: "On Matrimony",
    slug: "baltimore-catechism-i-lesson-32-on-matrimony",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-32-on-matrimony/",
    file: "data/lessons/lesson-32.json",
    itemCount: 3
  },
  {
    lesson: 33,
    title: "On the Sacramentals",
    slug: "baltimore-catechism-i-lesson-33-on-the-sacramentals",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-33-on-the-sacramentals/",
    file: "data/lessons/lesson-33.json",
    itemCount: 7
  },
  {
    lesson: 34,
    title: "On Prayer",
    slug: "baltimore-catechism-i-lesson-34-on-prayer",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-34-on-prayer/",
    file: "data/lessons/lesson-34.json",
    itemCount: 6
  },
  {
    lesson: 35,
    title: "On the Commandments of God",
    slug: "baltimore-catechism-i-lesson-35-on-the-commandments-of-god",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-35-on-the-commandments-of-god/",
    file: "data/lessons/lesson-35.json",
    itemCount: 2
  },
  {
    lesson: 36,
    title: "On the First Commandment",
    slug: "baltimore-catechism-i-lesson-36-on-the-first-commandment",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-36-on-the-first-commandment/",
    file: "data/lessons/lesson-36.json",
    itemCount: 9
  },
  {
    lesson: 37,
    title: "The 1st Commandment; On the Honor & Invocation of Saints",
    slug: "baltimore-catechism-i-lesson-37-the-1st-commandment-on-the-honor-invocation-of-saints",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-37-the-1st-commandment-on-the-honor-invocation-of-saints/",
    file: "data/lessons/lesson-37.json",
    itemCount: 8
  },
  {
    lesson: 38,
    title: "From the 2nd-4th Commandment",
    slug: "baltimore-catechism-i-lesson-38-from-the-2nd-4th-commandment",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-38-from-the-2nd-4th-commandment/",
    file: "data/lessons/lesson-38.json",
    itemCount: 11
  },
  {
    lesson: 39,
    title: "From the 4th-7th Commandment",
    slug: "baltimore-catechism-i-lesson-39-from-the-4th-7th-commandment",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-39-from-the-4th-7th-commandment/",
    file: "data/lessons/lesson-39.json",
    itemCount: 11
  },
  {
    lesson: 40,
    title: "From the 7th to 10th Commandment",
    slug: "baltimore-catechism-i-lesson-40-from-the-7th-to-10th-commandment",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-40-from-the-7th-to-10th-commandment/",
    file: "data/lessons/lesson-40.json",
    itemCount: 14
  },
  {
    lesson: 41,
    title: "On the 1st and 2nd Commandments of the Church",
    slug: "baltimore-catechism-i-lesson-41-on-the-1st-and-2nd-commandments-of-the-church",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-41-on-the-1st-and-2nd-commandments-of-the-church/",
    file: "data/lessons/lesson-41.json",
    itemCount: 5
  },
  {
    lesson: 42,
    title: "On the 3rd – 6th Commandments of the Church",
    slug: "baltimore-catechism-i-lesson-42-on-the-3rd-6th-commandments-of-the-church",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-42-on-the-3rd-6th-commandments-of-the-church/",
    file: "data/lessons/lesson-42.json",
    itemCount: 4
  },
  {
    lesson: 43,
    title: "On the Last Judgment and the Resurrection, Hell, Purgatory and Heaven",
    slug: "baltimore-catechism-i-lesson-43-on-the-last-judgment-and-the-resurrection-hell-purgatory-and-heaven",
    sourceUrl: "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-43-on-the-last-judgment-and-the-resurrection-hell-purgatory-and-heaven/",
    file: "data/lessons/lesson-43.json",
    itemCount: 8
  }
];

const lessonCache = new Map();
const itemCache = new Map();

for (const prayer of PRAYERS) {
  itemCache.set(prayer.id, prayer);
}

/**
 * Fetch and cache a sharded catechism lesson JSON file on demand.
 */
export async function loadCatechismLesson(lessonNumber) {
  const num = Number(lessonNumber);
  if (lessonCache.has(num)) {
    return lessonCache.get(num);
  }

  const meta = CATECHISM_LESSONS.find((l) => l.lesson === num);
  const padded = String(num).padStart(2, "0");
  const filePath = meta?.file || `data/lessons/lesson-${padded}.json`;

  let response;
  try {
    response = await fetch(`./${filePath}`, { cache: "no-cache" });
  } catch (networkErr) {
    throw new Error(
      `Could not fetch ${filePath}. If you opened index.html directly via file://, run a local server (e.g. "python -m http.server 8000") so fetch() can load lesson files.`
    );
  }

  if (!response.ok) {
    throw new Error(
      `Failed to load Lesson ${padded} (${response.status} ${response.statusText}) from ${filePath}.`
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Lesson file ${filePath} contains invalid JSON.`);
  }

  if (!data || !Array.isArray(data.items)) {
    throw new Error(`Lesson file ${filePath} is missing an "items" array.`);
  }

  lessonCache.set(num, data);
  for (const item of data.items) {
    itemCache.set(item.id, item);
  }
  return data;
}

/**
 * Return a lesson payload synchronously if already cached.
 */
export function getLoadedLesson(lessonNumber) {
  return lessonCache.get(Number(lessonNumber)) || null;
}

/**
 * Parse a catechism item id (e.g. "bc1-l01-q04") to its lesson number.
 */
export function findLessonForItemId(itemId) {
  if (typeof itemId !== "string") return null;
  const match = itemId.match(/^bc\d+-l(\d+)-/i);
  return match ? Number(match[1]) : null;
}

/**
 * Retrieve a prayer or already-loaded catechism item by ID.
 */
export function getItemById(itemId) {
  return itemCache.get(itemId) || null;
}

/**
 * Retrieve an item by ID, fetching its sharded lesson file if needed.
 */
export async function resolveItemById(itemId) {
  const existing = getItemById(itemId);
  if (existing) return existing;

  const lessonNum = findLessonForItemId(itemId);
  if (lessonNum !== null) {
    await loadCatechismLesson(lessonNum);
    return getItemById(itemId);
  }
  return null;
}
