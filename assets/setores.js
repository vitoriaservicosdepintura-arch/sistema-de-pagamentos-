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
