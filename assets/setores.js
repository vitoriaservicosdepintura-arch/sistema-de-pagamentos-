/* Setores do MkonPay: cada setor traz as suas categorias de trabalho, tipos de obra/serviço,
   produtos sugeridos, funções da equipa e despesas próprias.
   cats: [id, nome, emoji, ícone desenhado (opcional, de obra-icones.js)] */
(function(){
  const O=['outro','Outro trabalho','🧰','outro'];
  const S={
    construcao:{nome:'Construção civil',emo:'🏗️',cor:'c-laranja',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['pedreiro','Pedreiro e alvenaria','🧱','pedreiro'],['pintura','Pintura','🎨','pintura'],['pladur','Pladur e tetos falsos','📐','pladur'],['canalizacao','Canalização','🚿','canalizacao'],['eletricidade','Eletricidade','⚡','eletricidade'],['carpintaria','Carpintaria','🪚','carpintaria'],['serralharia','Serralharia e ferragens','🔩','serralharia'],['pavimentos','Pavimentos e azulejos','🧱','pavimentos'],['telhado','Telhados e coberturas','🏠','telhado'],['capoto','Isolamento e capoto','🧊','capoto'],['vidros','Vidros e caixilharia','🪟','vidros'],['avac','Climatização (AVAC)','❄️','avac'],['demolicao','Demolição','🔨','demolicao'],['limpeza','Limpeza final','🧹','limpeza'],O],
      tipos:[['nova','Construção nova','🏗️','construcao'],['remodelacao','Remodelação','🛠️','remodelacao'],['reabilitacao','Reabilitação','🏚️','reabilitacao'],'cats'],
      prod:{pintura:['Tinta plástica','Tinta de esmalte','Primário','Massa fina','Massa de reparação','Fita de pintor','Rolos e trinchas','Lixa'],pladur:['Placas de pladur','Perfis montantes','Perfis canais','Parafusos','Fita de juntas','Massa de juntas','Lã de rocha'],pedreiro:['Cimento','Areia','Tijolo','Bloco de cimento','Cal','Ferro','Rede'],canalizacao:['Tubo multicamada','Tubo PVC','Acessórios','Torneiras','Sifões','Válvulas'],eletricidade:['Cabo elétrico','Tubo VD','Caixas de derivação','Tomadas','Interruptores','Disjuntores','Quadro elétrico'],pavimentos:['Azulejo','Mosaico','Cola de azulejo','Betume de juntas','Cruzetas','Rodapé'],carpintaria:['Madeira','Portas','Rodapés','Dobradiças','Verniz'],serralharia:['Perfis de ferro','Chapa','Dobradiças','Fechaduras','Parafusos'],telhado:['Telha','Painel sandwich','Rufos','Caleiras','Tela impermeável'],capoto:['Placas EPS','Cola e argamassa','Rede de fibra','Buchas','Acabamento'],limpeza:['Detergente','Desengordurante','Sacos do lixo','Panos'],outro:['Material']},
      funcoes:['Pedreiro','Servente','Encarregado de obra','Eletricista','Canalizador','Pintor','Carpinteiro','Carpinteiro de cofragem','Armador de ferro','Serralheiro','Soldador','Ladrilhador','Estucador','Pladurista','Telhadista','Calceteiro','Vidraceiro','Técnico de AVAC','Manobrador de máquinas','Motorista'],
      desp:[]},

    pintura:{nome:'Pintura',emo:'🎨',cor:'c-azul',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['pint_predios','Pintura de prédios','🏢','pintura'],['pint_casas','Pintura de moradias e casas','🏠','pintura'],['pint_interior','Pintura de interiores','🛋️','pintura'],['pint_fachada','Pintura de fachadas','🧱','pintura'],['repintura','Repinturas e retoques','🖌️','pintura'],['pint_esmalte','Esmaltes, portas e janelas','🚪','pintura'],['pint_madeira','Vernizes e madeiras','🪵','carpintaria'],['impermeab','Impermeabilização','💧','telhado'],['pint_decor','Pintura decorativa e texturas','✨','pintura'],['pint_industrial','Pintura industrial e de pavimentos','🏭','pintura'],['pint_prep','Preparação: lixar, massa e primário','🧽','pintura'],['pint_condominio','Condomínios e escadas','🏬','pintura'],O],
      tipos:['cats'],
      prod:{_:['Tinta plástica interior','Tinta para fachadas','Tinta de esmalte','Primário','Selante','Massa fina','Massa de reparação','Fita de pintor','Plástico de proteção','Rolos','Trinchas','Lixa','Diluente'],pint_madeira:['Verniz','Velatura','Óleo para madeira','Lixa'],impermeab:['Tela líquida','Membrana impermeável','Primário de aderência','Rede de reforço'],pint_industrial:['Tinta epóxi','Tinta de poliuretano','Primário anticorrosivo'],pint_esmalte:['Esmalte aquoso','Esmalte sintético','Primário para metal','Primário para madeira']},
      funcoes:['Pintor','Ajudante de pintor','Encarregado de pintura','Pintor de fachadas (trabalhos em altura)','Estucador','Servente'],
      desp:[['tintas','Tintas e vernizes','🎨','c-azul'],['consumiveis','Rolos, trinchas e fitas','🖌️','c-laranja']]},

    limpeza:{nome:'Limpeza',emo:'🧹',cor:'c-ciano',termo:['Serviço','Serviços','Novo serviço','serviço'],
      cats:[['limp_posobra','Limpeza pós-obra','🏗️','limpeza'],['limp_domestica','Limpeza doméstica','🏠','limpeza'],['limp_unica','Limpeza única (pontual)','✨','limpeza'],['limp_regular','Limpeza regular (semanal ou mensal)','📅','limpeza'],['limp_escritorio','Escritórios e lojas','🏢','limpeza'],['limp_condominio','Condomínios e escadas','🏬','limpeza'],['limp_vidros','Vidros e janelas','🪟','vidros'],['limp_estofos','Estofos, alcatifas e tapetes','🛋️','limpeza'],['limp_profunda','Cozinhas e casas de banho (profunda)','🧽','limpeza'],['limp_fachada','Fachadas e lavagem a pressão','💦','limpeza'],['limp_mudanca','Entrada ou saída de casa','📦','limpeza'],['limp_al','Alojamento local','🛏️','limpeza'],['limp_desinfecao','Desinfeção e higienização','🧴','limpeza'],['limp_exterior','Exteriores e jardins','🌿','limpeza'],O],
      tipos:['cats'],
      prod:{_:['Detergente multiusos','Desengordurante','Lixívia','Limpa-vidros','Desinfetante','Detergente para pavimentos','Panos de microfibra','Esfregões','Sacos do lixo','Luvas'],limp_posobra:['Removedor de cimento','Desincrustante','Lâminas raspadoras','Sacos de entulho','Aspirador industrial'],limp_vidros:['Limpa-vidros','Rodo','Lava-vidros','Varão telescópico'],limp_estofos:['Champô para estofos','Máquina de injeção-extração','Tira-nódoas'],limp_fachada:['Máquina de pressão','Detergente alcalino','Antimusgo']},
      funcoes:['Técnico de limpeza','Auxiliar de limpeza','Encarregado de limpeza','Limpador de vidros','Operador de máquina','Motorista'],
      desp:[['prod_limpeza','Produtos de limpeza','🧴','c-ciano'],['equip_limpeza','Máquinas e equipamentos','🧹','c-azul'],['fardamento','Fardamento','👕','c-roxo']]},

    eletricidade:{nome:'Eletricidade',emo:'⚡',cor:'c-laranja',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['el_instalacao','Instalação elétrica nova','⚡','eletricidade'],['el_remodelacao','Remodelação de instalação','🔌','eletricidade'],['el_quadros','Quadros elétricos','🗄️','eletricidade'],['el_iluminacao','Iluminação','💡','eletricidade'],['el_tomadas','Tomadas e interruptores','🔌','eletricidade'],['el_ited','Telecomunicações (ITED)','📡','eletricidade'],['el_solar','Painéis solares','☀️','eletricidade'],['el_carregador','Carregadores de carros elétricos','🚗','eletricidade'],['el_seguranca','Alarmes e videovigilância','📹','eletricidade'],['el_avarias','Reparação de avarias','🛠️','eletricidade'],['el_certificacao','Certificação e inspeção','📑','eletricidade'],O],
      tipos:['cats'],
      prod:{_:['Cabo elétrico','Tubo VD','Caixas de derivação','Tomadas','Interruptores','Disjuntores','Diferencial','Quadro elétrico','Ligadores'],el_iluminacao:['Focos LED','Fita LED','Candeeiros','Drivers'],el_solar:['Painéis fotovoltaicos','Inversor','Estrutura de fixação','Cabo solar'],el_ited:['Cabo UTP','Cabo coaxial','Tomadas RJ45','Bastidor']},
      funcoes:['Eletricista','Ajudante de eletricista','Técnico ITED','Técnico de painéis solares','Encarregado'],
      desp:[['material_el','Material elétrico','🔌','c-laranja']]},

    canalizacao:{nome:'Canalização',emo:'🚿',cor:'c-ciano',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['can_agua','Redes de água','🚰','canalizacao'],['can_esgotos','Esgotos e drenagem','🕳️','canalizacao'],['can_wc','Casas de banho','🛁','canalizacao'],['can_cozinha','Cozinhas','🍽️','canalizacao'],['can_aquecimento','Aquecimento e caldeiras','🔥','canalizacao'],['can_esquentador','Esquentadores e termoacumuladores','♨️','canalizacao'],['can_gas','Redes de gás','🔥','canalizacao'],['can_fugas','Deteção e reparação de fugas','💧','canalizacao'],['can_desentupir','Desentupimentos','🪠','canalizacao'],['can_bombas','Bombas e furos','⚙️','canalizacao'],O],
      tipos:['cats'],
      prod:{_:['Tubo multicamada','Tubo PVC','Tubo PPR','Acessórios','Torneiras','Sifões','Válvulas','Fita de teflon','Silicone'],can_wc:['Sanita','Lavatório','Base de duche','Misturadora','Autoclismo'],can_aquecimento:['Caldeira','Radiadores','Coletor','Vaso de expansão'],can_gas:['Tubo de cobre','Válvula de corte','Redutor']},
      funcoes:['Canalizador','Ajudante de canalizador','Técnico de gás','Técnico de aquecimento','Encarregado'],
      desp:[['material_can','Material de canalização','🚰','c-ciano']]},

    pladur:{nome:'Pladur e tetos falsos',emo:'📐',cor:'c-azul',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['pl_paredes','Paredes divisórias','📐','pladur'],['pl_tetos','Tetos falsos','⬜','pladur'],['pl_sancas','Sancas e iluminação','💡','pladur'],['pl_acustico','Isolamento acústico','🔇','pladur'],['pl_termico','Isolamento térmico','🧊','capoto'],['pl_revest','Revestimento de paredes','🧱','pladur'],['pl_moveis','Nichos e móveis em pladur','🗄️','pladur'],['pl_reparacao','Reparações e acabamentos','🛠️','pladur'],O],
      tipos:['cats'],
      prod:{_:['Placas de pladur','Placas hidrófugas','Perfis montantes','Perfis canais','Parafusos','Fita de juntas','Massa de juntas','Lã de rocha','Cantoneiras']},
      funcoes:['Pladurista','Ajudante','Estucador','Encarregado'],
      desp:[]},

    telhado:{nome:'Telhados e coberturas',emo:'🏠',cor:'c-laranja',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['tel_novo','Telhados novos','🏠','telhado'],['tel_reparacao','Reparação de telhados','🛠️','telhado'],['tel_impermeab','Impermeabilização','💧','telhado'],['tel_caleiras','Caleiras e rufos','🌧️','telhado'],['tel_claraboias','Claraboias e janelas de telhado','🪟','telhado'],['tel_sandwich','Painel sandwich','🧇','telhado'],['tel_limpeza','Limpeza de telhados','🧹','limpeza'],['tel_amianto','Remoção de amianto','☣️','demolicao'],['tel_isolamento','Isolamento de coberturas','🧊','capoto'],O],
      tipos:['cats'],
      prod:{_:['Telha','Painel sandwich','Rufos','Caleiras','Tela impermeável','Ripas','Parafusos autoperfurantes','Silicone','Espuma']},
      funcoes:['Telhadista','Ajudante','Serralheiro','Encarregado'],
      desp:[]},

    pavimentos:{nome:'Pavimentos e revestimentos',emo:'🧱',cor:'c-roxo',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['pav_ceramico','Cerâmica e mosaico','🧱','pavimentos'],['pav_azulejo','Azulejo','🔲','pavimentos'],['pav_flutuante','Flutuante e vinílico','🪵','pavimentos'],['pav_madeira','Soalho de madeira','🪵','carpintaria'],['pav_microcimento','Microcimento','⬜','pavimentos'],['pav_epoxi','Epóxi','✨','pavimentos'],['pav_calcada','Calçada e pavê','🪨','pavimentos'],['pav_betonilha','Betonilha e regularização','🧱','pedreiro'],['pav_rodape','Rodapés e remates','📏','pavimentos'],O],
      tipos:['cats'],
      prod:{_:['Azulejo','Mosaico','Cola de azulejo','Betume de juntas','Cruzetas','Rodapé','Nivelador','Primário'],pav_flutuante:['Piso flutuante','Base isolante','Perfis de remate'],pav_microcimento:['Microcimento','Primário','Verniz'],pav_epoxi:['Resina epóxi','Primário','Areia de quartzo']},
      funcoes:['Ladrilhador','Assentador de pavimentos','Calceteiro','Ajudante','Encarregado'],
      desp:[]},

    serralharia:{nome:'Serralharia',emo:'🔩',cor:'c-azul',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['ser_portoes','Portões','🚪','serralharia'],['ser_grades','Gradeamentos','🔲','serralharia'],['ser_escadas','Escadas metálicas','🪜','serralharia'],['ser_estruturas','Estruturas metálicas','🏗️','serralharia'],['ser_guardas','Guardas e corrimãos','🛡️','serralharia'],['ser_aluminio','Caixilharia de alumínio','🪟','vidros'],['ser_inox','Trabalhos em inox','✨','serralharia'],['ser_solda','Soldadura e reparações','🔥','serralharia'],O],
      tipos:['cats'],
      prod:{_:['Perfis de ferro','Tubo quadrado','Chapa','Dobradiças','Fechaduras','Parafusos','Elétrodos','Discos de corte','Primário anticorrosivo','Tinta de esmalte']},
      funcoes:['Serralheiro','Soldador','Ajudante','Montador','Encarregado'],
      desp:[['material_ser','Ferro e alumínio','🔩','c-azul']]},

    carpintaria:{nome:'Carpintaria',emo:'🪚',cor:'c-laranja',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['car_portas','Portas','🚪','carpintaria'],['car_roupeiros','Roupeiros e armários','🗄️','carpintaria'],['car_cozinhas','Móveis de cozinha','🍽️','carpintaria'],['car_soalho','Soalhos e decks','🪵','carpintaria'],['car_escadas','Escadas de madeira','🪜','carpintaria'],['car_cofragem','Cofragem','🧱','carpintaria'],['car_estruturas','Estruturas de madeira','🏠','telhado'],['car_janelas','Janelas e portadas','🪟','carpintaria'],O],
      tipos:['cats'],
      prod:{_:['Madeira','MDF','Contraplacado','Portas','Rodapés','Dobradiças','Corrediças','Puxadores','Cola','Verniz']},
      funcoes:['Carpinteiro','Marceneiro','Carpinteiro de cofragem','Ajudante','Encarregado'],
      desp:[['madeiras','Madeiras e ferragens','🪵','c-laranja']]},

    capoto:{nome:'Isolamentos e capoto',emo:'🧊',cor:'c-ciano',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['cap_etics','Capoto (ETICS)','🧊','capoto'],['cap_termico','Isolamento térmico','🌡️','capoto'],['cap_acustico','Isolamento acústico','🔇','pladur'],['cap_impermeab','Impermeabilização','💧','telhado'],['cap_ventilada','Fachadas ventiladas','🏢','capoto'],['cap_projetado','Isolamento projetado','💨','capoto'],['cap_coberturas','Coberturas e terraços','🏠','telhado'],O],
      tipos:['cats'],
      prod:{_:['Placas EPS','Placas XPS','Lã de rocha','Cola e argamassa','Rede de fibra','Buchas','Perfis de arranque','Acabamento','Primário']},
      funcoes:['Aplicador de capoto','Ajudante','Pintor','Encarregado'],
      desp:[]},

    terras:{nome:'Movimentação de terras',emo:'🚜',cor:'c-laranja',termo:['Obra','Obras','Nova obra','obra'],
      cats:[['ter_escavacao','Escavações','🚜','construcao'],['ter_aterros','Aterros','⛰️','construcao'],['ter_terraplanagem','Terraplanagem','🚧','construcao'],['ter_demolicao','Demolições','🔨','demolicao'],['ter_valas','Abertura de valas','🕳️','construcao'],['ter_limpeza','Limpeza de terrenos','🌿','limpeza'],['ter_transporte','Transporte de terras e entulho','🚚','construcao'],['ter_muros','Muros de suporte','🧱','pedreiro'],['ter_drenagem','Drenagem','💧','canalizacao'],O],
      tipos:['cats'],
      prod:{_:['Tout-venant','Brita','Areia','Terra vegetal','Tubo de drenagem','Geotêxtil','Gasóleo']},
      funcoes:['Manobrador de máquinas','Motorista','Servente','Encarregado'],
      desp:[]}
  };
  // nome do setor no cadastro → chave do setor
  const MAPA={'Construção civil':'construcao','Construção e obras':'construcao','Remodelações':'construcao','Subempreitadas':'construcao','Outro':'construcao',
    'Pintura da construção civil':'pintura','Pintura':'pintura','Limpeza':'limpeza','Limpeza e pós-obra':'limpeza','Eletricidade':'eletricidade','Canalização':'canalizacao',
    'Pladur e tetos falsos':'pladur','Telhados e coberturas':'telhado','Pavimentos e revestimentos':'pavimentos','Serralharia':'serralharia','Carpintaria':'carpintaria',
    'Isolamentos e capoto':'capoto','Movimentação de terras':'terras'};
  window.SETORES=S; window.SETOR_DE=n=>MAPA[n]||'construcao';
})();
/* ----- catálogo alargado de produtos por setor (sugestões, sem preços) ----- */
(function(){
  const S=window.SETORES, add=(k,o)=>{ const p=S[k].prod=S[k].prod||{}; Object.keys(o).forEach(c=>{ p[c]=[...new Set([...(p[c]||[]),...o[c]])]; }); };
  const campos={
    construcao:{prod:'ex: Cimento',ref:['Cor, código ou referência','ex: CEM II 32,5 · Ref. 1234'],marca:'ex: Secil, Weber, Sika'},
    pintura:{prod:'ex: Tinta plástica',ref:['Cor, código ou referência','ex: Branco RAL 9010 · CIN 1234'],marca:'ex: CIN, Robbialac, Barbot, Dyrup'},
    limpeza:{prod:'ex: Desengordurante',ref:['Referência, aroma ou diluição','ex: 5 L · diluir 1:20 · limão'],marca:'ex: Greendet, Christeyns, Kärcher, Vileda'},
    eletricidade:{prod:'ex: Cabo H07V-U 2,5 mm²',ref:['Secção, potência ou referência','ex: 3G2,5 · 16 A · IP44'],marca:'ex: Legrand, Schneider, Hager, Efapel'},
    canalizacao:{prod:'ex: Tubo multicamada 16 mm',ref:['Diâmetro, medida ou referência','ex: Ø20 · 1/2" · PN16'],marca:'ex: Roca, Grohe, Geberit, Vulcano'},
    pladur:{prod:'ex: Placa de pladur 13 mm',ref:['Espessura, medida ou referência','ex: 12,5 mm · 1200×2500 · BA13'],marca:'ex: Knauf, Placo, Pladur'},
    telhado:{prod:'ex: Telha lusa',ref:['Cor, modelo ou medida','ex: Vermelha · 40 mm · RAL 3009'],marca:'ex: CS Telhas, Umbelino, Onduline'},
    pavimentos:{prod:'ex: Cola de azulejo C2',ref:['Cor, formato ou referência','ex: 60×60 · Cinza · C2TE'],marca:'ex: Revigrés, Recer, Weber, Mapei'},
    serralharia:{prod:'ex: Tubo quadrado 40×40',ref:['Medida, espessura ou referência','ex: 40×40×2 mm · S235'],marca:'ex: Ferpinta, Esab, Bosch'},
    carpintaria:{prod:'ex: MDF hidrófugo 19 mm',ref:['Madeira, medida ou acabamento','ex: Carvalho · 19 mm · lacado branco'],marca:'ex: Sonae Arauco, Blum, Hettich'},
    capoto:{prod:'ex: Placa EPS 60 mm',ref:['Espessura, densidade ou referência','ex: 60 mm · EPS 100 · grafite'],marca:'ex: Weber, Sika, CIN-k, Saint-Gobain'},
    terras:{prod:'ex: Tout-venant',ref:['Granulometria, medida ou referência','ex: 0/31,5 · m³'],marca:'ex: Secil, Mota-Engil, pedreira local'}
  };
  Object.keys(campos).forEach(k=>{ if(S[k]) S[k].campos=campos[k]; });

  add('construcao',{_:['Cimento','Areia','Brita','Tijolo','Bloco de cimento','Cal hidráulica','Argamassa pré-doseada','Betão pronto','Ferro (varão)','Malha-sol','Cofragem','Pregos','Parafusos e buchas','Tela impermeável','Isolamento térmico','Sacos de entulho','EPI (capacete, luvas, botas)']});
  add('pintura',{_:['Tinta plástica interior mate','Tinta plástica acetinada','Tinta lavável','Tinta anti-humidade','Tinta antifungos','Tinta para fachadas','Tinta elastomérica','Tinta texturada','Tinta de esmalte aquoso','Tinta de esmalte sintético','Tinta para pavimentos','Tinta para tetos','Primário acrílico','Primário fixador (isolante)','Primário para metal','Primário para madeira','Primário anticorrosivo','Selante','Massa fina','Massa de enchimento','Massa de reparação','Massa para madeira','Gesso cartonado (para remendos)','Verniz','Velatura','Diluente','Aguarrás','Removedor de tinta','Fita de pintor','Fita de papel crepe','Plástico de proteção','Cartão de proteção de pavimentos','Rolos de pintura','Rolos de espuma','Trinchas','Pincéis','Tabuleiro de pintura','Extensor (cabo telescópico)','Espátulas','Lixa de água','Lixa de papel','Esponja abrasiva','Silicone acrílico','Acrílico (betume de juntas)','Pistola de pintura (airless)','Escadote','Andaime']});
  add('limpeza',{_:['Detergente multiusos','Detergente neutro para pavimentos','Detergente desengordurante','Desincrustante ácido','Desincrustante alcalino','Lixívia','Cloro','Desinfetante','Álcool 70%','Limpa-vidros','Limpa-inox','Limpa-móveis','Cera para pavimentos','Decapante de ceras','Detergente para loiça','Detergente para máquina de loiça','Abrillantador','Ambientador','Neutralizador de odores','Tira-nódoas','Champô para alcatifas','Detergente para casa de banho','Anticalcário','Gel WC','Sabonete líquido','Gel desinfetante de mãos','Panos de microfibra','Panos de cozinha','Esfregões','Esponjas','Escovas','Vassouras','Vassoura de exterior','Pá do lixo','Esfregona','Balde com espremedor','Carro de limpeza','Mopa plana','Rodo de pavimento','Rodo de vidros','Lava-vidros','Varão telescópico','Raspador de vidros','Lâminas raspadoras','Aspirador','Aspirador de água e pó','Máquina de lavar pavimentos','Enceradora (monodisco)','Máquina de pressão','Máquina de vapor','Pulverizadores','Doseadores','Sacos do lixo','Contentores','Luvas de nitrilo','Luvas de borracha','Máscaras','Fardamento','Calçado antiderrapante','Placa de piso molhado','Papel higiénico','Toalhas de papel','Rolos industriais'],
    limp_posobra:['Limpador pós-obra','Removedor de cimento','Removedor de argamassa e rejuntes','Desincrustante ácido','Desengordurante alcalino','Removedor de tinta e silicone','Lâminas raspadoras','Espátulas','Aspirador industrial de água e pó','Escova de cerdas duras','Sacos de entulho','Selante para pedra'],
    limp_vidros:['Limpa-vidros','Concentrado para vidros','Rodo de vidros','Lava-vidros','Varão telescópico','Raspador de vidros','Panos de microfibra para vidros','Escada','Sistema de água pura'],
    limp_estofos:['Champô para estofos','Champô para alcatifas','Tira-nódoas','Neutralizador de odores','Máquina de injeção-extração','Escova de estofos','Aspirador'],
    limp_fachada:['Máquina de pressão','Detergente alcalino','Antimusgo','Antigrafiti','Hidrorrepelente','Escovas rotativas','Lança telescópica'],
    limp_desinfecao:['Desinfetante virucida','Desinfetante bactericida','Álcool 70%','Nebulizador','Pulverizador','Luvas de nitrilo','Máscaras FFP2','Batas descartáveis'],
    limp_al:['Lençóis e toalhas','Amenities (sabonete, champô)','Papel higiénico','Detergente de roupa','Amaciador','Saco de roupa suja','Ambientador'],
    limp_exterior:['Vassoura de exterior','Soprador de folhas','Corta-relva','Sacos de jardim','Antimusgo','Máquina de pressão']});
  add('eletricidade',{_:['Cabo H07V-U','Cabo H07V-K','Cabo XV','Cabo VV','Tubo VD','Tubo ERM','Calha técnica','Caixas de derivação','Caixas de aparelhagem','Tomadas','Interruptores','Comutadores','Disjuntores','Interruptor diferencial','Quadro elétrico','Barramentos','Terminais','Ligadores rápidos','Fita isoladora','Abraçadeiras','Buchas e parafusos','Elétrodo de terra','Descarregador de sobretensões','Contador','Temporizador','Detetor de movimento','Multímetro']});
  add('canalizacao',{_:['Tubo multicamada','Tubo PEX','Tubo PPR','Tubo PVC','Tubo de cobre','Acessórios de compressão','Acessórios de pressão (press-fit)','Curvas e tês','Válvulas de seccionamento','Válvula antirretorno','Redutor de pressão','Torneiras','Misturadoras','Sifões','Ralos','Autoclismo','Sanita','Lavatório','Base de duche','Banheira','Esquentador','Termoacumulador','Caldeira','Radiadores','Bomba de água','Vaso de expansão','Fita de teflon','Cânhamo e pasta','Silicone sanitário','Cola PVC','Isolamento de tubos']});
  add('pladur',{_:['Placa standard (BA13)','Placa hidrófuga','Placa corta-fogo','Placa acústica','Perfil montante','Perfil canal','Perfil de teto (F47)','Pendurais','Varão roscado','Parafusos de pladur','Fita de juntas','Fita de papel','Massa de juntas','Massa de acabamento','Cantoneiras','Lã de rocha','Lã de vidro','Fita de dessolidarização','Buchas para pladur','Alçapão de visita']});
  add('telhado',{_:['Telha lusa','Telha marselha','Telha de capa e canal','Cumeeiras','Painel sandwich','Chapa ondulada','Placa de fibrocimento sem amianto','Subtelha','Ripas','Vigas','Rufos','Caleiras','Tubo de queda','Tela asfáltica','Membrana impermeável','Tela líquida','Isolamento XPS','Parafusos autoperfurantes','Silicone de exterior','Espuma de poliuretano','Linha de vida','Arnês de segurança']});
  add('pavimentos',{_:['Azulejo','Mosaico','Porcelânico','Grés','Pedra natural','Cola de azulejo C1','Cola de azulejo C2','Cola flexível','Betume de juntas','Betume epóxi','Cruzetas','Niveladores de cerâmica','Primário','Autonivelante','Membrana de dessolidarização','Perfis de remate','Rodapé','Piso flutuante','Vinílico','Base isolante','Soalho','Verniz para soalho','Microcimento','Resina epóxi','Calçada','Pavê','Areia de assentamento']});
  add('serralharia',{_:['Tubo quadrado','Tubo retangular','Tubo redondo','Barra chata','Cantoneira','Perfil em U','Perfil em I e H','Chapa lisa','Chapa xadrez','Rede metálica','Varão','Dobradiças','Fechaduras','Motor de portão','Calhas de portão','Rodas de portão','Elétrodos','Arame de soldar','Gás de soldadura','Discos de corte','Discos de rebarbar','Parafusos e porcas','Buchas químicas','Primário anticorrosivo','Tinta de esmalte','Galvanização a frio']});
  add('carpintaria',{_:['Madeira maciça','MDF','MDF hidrófugo','Contraplacado','Aglomerado','OSB','Melamina','Folheado','Orla','Portas interiores','Aros e guarnições','Rodapés','Dobradiças','Corrediças','Puxadores','Fechaduras','Cola de madeira','Massa para madeira','Parafusos','Cavilhas','Verniz','Velatura','Óleo para madeira','Lixa','Painéis de cofragem','Barrotes']});
  add('capoto',{_:['Placa EPS','Placa EPS grafite','Placa XPS','Lã de rocha','Cortiça','Cola e argamassa de capoto','Rede de fibra de vidro','Buchas de fixação','Perfil de arranque','Cantoneiras com rede','Primário','Revestimento acrílico','Revestimento siloxano','Membrana impermeável','Espuma projetada','Selante de juntas']});
  add('terras',{_:['Tout-venant','Brita','Gravilha','Areia','Pó de pedra','Terra vegetal','Saibro','Geotêxtil','Tubo de drenagem','Manilhas','Caixas de visita','Betão','Gasóleo','Aluguer de escavadora','Aluguer de camião','Contentor de entulho']});
})();
