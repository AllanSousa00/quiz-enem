(function () {
  "use strict";

  const BANCO_QUESTOES = window.QUESTION_BANK || {};
  const MATERIAS = [
    "Língua Portuguesa",
    "Matemática",
    "Ciências",
    "História",
    "Geografia",
    "Filosofia",
    "Sociologia",
  ];

  const ROTULOS_MATERIA = {
    "Língua Portuguesa": "Português",
    Matemática: "Matemática",
    Ciências: "Ciências",
    História: "História",
    Geografia: "Geografia",
    Filosofia: "Filosofia",
    Sociologia: "Sociologia",
  };

  const CHAVE_CONFIG = "quiz_enem_settings_v1";
  const CHAVE_HISTORICO = "quiz_enem_history_v1";
  const QUESTOES_POR_RODADA = 20;
  const TEMPO_AVANCAR_MS = 1200;
  const LIMPA_SUFIXO_RE = /\s*\((?:vers[aã]o complementar\s*\d+|extra\s*\d+)\)/gi;
  const MSG_ACERTO = ["Boa, acertou!", "Mandou bem!", "Essa foi na mosca!"];
  const MSG_ERRO = ["Quase!", "Não foi dessa vez.", "Errou essa."];

  const materiasDisponiveis = MATERIAS.filter((materia) => {
    const lista = BANCO_QUESTOES[materia];
    return Array.isArray(lista) && lista.length > 0;
  });

  if (materiasDisponiveis.length === 0) {
    window.alert("Não achei perguntas em dados/perguntas.js.");
    return;
  }

  const telas = {
    home: porId("screen-home"),
    options: porId("screen-options"),
    subjects: porId("screen-subjects"),
    select: porId("screen-select"),
    settings: porId("screen-settings"),
    result: porId("screen-result"),
  };

  const ui = {
    modalSobre: porId("about-modal"),
    configFundo: porId("settings-bg"),
    configStatus: porId("settings-status"),
    quizMeta: porId("quiz-meta"),
    quizPergunta: porId("quiz-question"),
    quizFeedback: porId("quiz-feedback"),
    botoesResposta: Array.from(document.querySelectorAll(".quiz-option")),
    resultadoModo: porId("result-mode"),
    resultadoScore: porId("result-score"),
    resultadoNota: porId("result-note"),
  };

  let audioCtx = null;

  const estado = {
    somLigado: true,
    temaEscuro: false,
    historicoQuestoes: {},
    telaAtual: "home",
    telaRetorno: "home",
    fila: [],
    indice: 0,
    pontos: 0,
    questaoAtual: null,
    modoAtual: null,
    bloqueado: false,
    timer: null,
  };

  iniciar();

  function iniciar() {
    carregarConfiguracoes();
    carregarHistorico();
    aplicarTema();
    atualizarVisualConfiguracoes();
    registrarEventos();
    registrarBotoesMaterias();
  }

  function registrarEventos() {
    const eventosClique = {
      "btn-home-start": () => {
        cliqueUI();
        mostrarTela("options");
      },
      "btn-home-about": () => {
        cliqueUI();
        abrirPainelSobre();
      },
      "btn-home-settings": () => {
        cliqueUI();
        abrirConfiguracoes("home");
      },
      "btn-option-subject": () => {
        cliqueUI();
        mostrarTela("subjects");
      },
      "btn-option-all": () => {
        cliqueUI();
        iniciarQuiz({ type: "all" });
      },
      "btn-option-back": () => {
        cliqueUI();
        mostrarTela("home");
      },
      "btn-options-gear": () => {
        cliqueUI();
        abrirConfiguracoes("options");
      },
      "btn-subjects-back": () => {
        cliqueUI();
        mostrarTela("home");
      },
      "btn-select-gear": () => {
        cliqueUI();
        abrirConfiguracoes("select");
      },
      "btn-settings-back": () => {
        cliqueUI();
        fecharConfiguracoes();
      },
      "btn-settings-exit": () => {
        cliqueUI();
        pararFluxoQuiz();
        mostrarTela("home");
      },
      "btn-toggle-sound": () => {
        estado.somLigado = !estado.somLigado;
        salvarConfiguracoes();
        atualizarVisualConfiguracoes();
        if (estado.somLigado) {
          tocarSom("tap");
        }
      },
      "btn-toggle-theme": () => {
        cliqueUI();
        estado.temaEscuro = !estado.temaEscuro;
        aplicarTema();
        salvarConfiguracoes();
        atualizarVisualConfiguracoes();
      },
      "btn-quiz-menu": () => {
        cliqueUI();
        pararFluxoQuiz();
        mostrarTela("home");
      },
      "btn-result-replay": () => {
        cliqueUI();
        if (!estado.modoAtual) {
          mostrarTela("options");
          return;
        }
        iniciarQuiz(estado.modoAtual);
      },
      "btn-result-select": () => {
        cliqueUI();
        mostrarTela("options");
      },
      "btn-result-home": () => {
        cliqueUI();
        mostrarTela("home");
      },
      "btn-about-close": () => {
        cliqueUI();
        fecharPainelSobre();
      },
    };

    Object.entries(eventosClique).forEach(([id, callback]) => ligarClique(id, callback));

    ui.botoesResposta.forEach((botao) => {
      botao.addEventListener("click", responderQuestao);
    });

    if (ui.modalSobre) {
      ui.modalSobre.addEventListener("click", (evento) => {
        if (evento.target === ui.modalSobre) {
          fecharPainelSobre();
        }
      });
    }

    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape") {
        fecharPainelSobre();
      }
    });
  }

  function registrarBotoesMaterias() {
    const botoes = [
      { id: "btn-subject-portugues", materia: "Língua Portuguesa" },
      { id: "btn-subject-matematica", materia: "Matemática" },
      { id: "btn-subject-ciencias", materia: "Ciências" },
      { id: "btn-subject-historia", materia: "História" },
      { id: "btn-subject-geografia", materia: "Geografia" },
      { id: "btn-subject-filosofia", materia: "Filosofia" },
      { id: "btn-subject-sociologia", materia: "Sociologia" },
    ];

    botoes.forEach(({ id, materia }) => {
      const botao = porId(id);
      if (!botao) {
        return;
      }

      const habilitado = materiasDisponiveis.includes(materia);
      botao.disabled = !habilitado;
      botao.title = habilitado
        ? `Jogar ${ROTULOS_MATERIA[materia] || materia}`
        : `Sem perguntas de ${ROTULOS_MATERIA[materia] || materia}`;

      if (!habilitado) {
        return;
      }

      botao.addEventListener("click", () => {
        cliqueUI();
        iniciarQuiz({ type: "subject", subject: materia });
      });
    });
  }

  function iniciarQuiz(modo) {
    pararFluxoQuiz();
    estado.modoAtual = modo;
    estado.indice = 0;
    estado.pontos = 0;
    estado.bloqueado = false;

    const fila = montarFila(modo);
    if (fila.length === 0) {
      window.alert("Esse modo está sem perguntas no momento.");
      mostrarTela("options");
      return;
    }

    estado.fila = fila;
    mostrarTela("select");
    renderizarQuestao();
  }

  function montarFila(modo) {
    if (modo.type === "all") {
      const pool = materiasDisponiveis.flatMap((materia) =>
        selecionarQuestoesMateria(materia, QUESTOES_POR_RODADA)
      );
      return embaralhar(pool);
    }

    return selecionarQuestoesMateria(modo.subject, QUESTOES_POR_RODADA);
  }

  function selecionarQuestoesMateria(materia, quantidade) {
    const questoes = (BANCO_QUESTOES[materia] || []).map((item) => normalizarQuestao(item, materia));
    const semDuplicadas = removerDuplicadas(questoes);
    return selecionarComHistorico(materia, semDuplicadas, quantidade);
  }

  function selecionarComHistorico(materia, questoes, quantidade) {
    const historico = new Set(estado.historicoQuestoes[materia] || []);
    let candidatas = embaralhar([...questoes]).filter(
      (questao) => !historico.has(criarChaveQuestao(questao))
    );

    // Quando acabar as inéditas dessa matéria, reinicia o ciclo.
    if (candidatas.length < quantidade) {
      estado.historicoQuestoes[materia] = [];
      historico.clear();
      candidatas = embaralhar([...questoes]);
    }

    const selecionadas = candidatas.slice(0, quantidade);
    const historicoAtualizado = new Set(estado.historicoQuestoes[materia] || []);
    selecionadas.forEach((questao) => historicoAtualizado.add(criarChaveQuestao(questao)));
    estado.historicoQuestoes[materia] = Array.from(historicoAtualizado);
    salvarHistorico();

    return selecionadas;
  }

  function removerDuplicadas(questoes) {
    const usadas = new Set();
    return questoes.filter((questao) => {
      const chave = criarChaveQuestao(questao);
      if (usadas.has(chave)) {
        return false;
      }
      usadas.add(chave);
      return true;
    });
  }

  function criarChaveQuestao(questao) {
    return [
      questao.question,
      questao.options[0]?.text || "",
      questao.options[1]?.text || "",
      questao.options[2]?.text || "",
      questao.options[3]?.text || "",
      questao.answer,
    ].join("|");
  }

  function normalizarQuestao(item, materia) {
    return {
      subject: materia,
      question: limparTextoQuestao(String(item.question || "").trim()),
      options: [
        { key: "A", text: String(item.options?.A || "") },
        { key: "B", text: String(item.options?.B || "") },
        { key: "C", text: String(item.options?.C || "") },
        { key: "D", text: String(item.options?.D || "") },
      ],
      answer: String(item.answer || "").trim().toUpperCase(),
    };
  }

  function limparTextoQuestao(texto) {
    return texto.replace(LIMPA_SUFIXO_RE, "").replace(/\s{2,}/g, " ").trim();
  }

  function renderizarQuestao() {
    if (estado.indice >= estado.fila.length) {
      finalizarQuiz();
      return;
    }

    estado.bloqueado = false;
    ui.quizFeedback.textContent = "";
    ui.quizFeedback.classList.remove("show");
    estado.questaoAtual = estado.fila[estado.indice];

    const modoLabel =
      estado.modoAtual?.type === "all"
        ? "Tudo misturado"
        : ROTULOS_MATERIA[estado.modoAtual?.subject] || estado.modoAtual?.subject || "";
    const progresso = `${estado.indice + 1}/${estado.fila.length}`;
    const materiaAtual = ROTULOS_MATERIA[estado.questaoAtual.subject] || estado.questaoAtual.subject;

    ui.quizMeta.textContent = `${modoLabel} | ${materiaAtual} | Questão ${progresso} | Pontuação ${estado.pontos}`;
    ui.quizPergunta.textContent = estado.questaoAtual.question;

    const opcoes = estado.questaoAtual.options;
    ui.botoesResposta.forEach((botao, indice) => {
      const opcao = opcoes[indice];
      botao.classList.remove("is-correct", "is-wrong");
      botao.classList.remove("is-entering");
      botao.disabled = false;
      botao.dataset.optionKey = opcao.key;

      const rotulo = `Alternativa ${opcao.key}: ${opcao.text}`;
      botao.setAttribute("aria-label", rotulo);
      botao.setAttribute("title", rotulo);
      botao.style.setProperty("--delay", `${indice * 45}ms`);
      botao.innerHTML = `<span class="letter">${opcao.key}</span><span>${opcao.text}</span>`;

      // Reinicia a animação a cada nova pergunta.
      void botao.offsetWidth;
      botao.classList.add("is-entering");
    });
  }

  function responderQuestao(evento) {
    if (estado.bloqueado || !estado.questaoAtual) {
      return;
    }

    estado.bloqueado = true;
    const botaoClicado = evento.currentTarget;
    const alternativaSelecionada = botaoClicado.dataset.optionKey;
    const alternativaCorreta = estado.questaoAtual.answer;

    ui.botoesResposta.forEach((botao) => {
      botao.disabled = true;
      if (botao.dataset.optionKey === alternativaCorreta) {
        botao.classList.add("is-correct");
      }
    });

    if (alternativaSelecionada === alternativaCorreta) {
      estado.pontos += 1;
      tocarSom("good");
      ui.quizFeedback.textContent = sorteia(MSG_ACERTO);
    } else {
      tocarSom("bad");
      botaoClicado.classList.add("is-wrong");

      const opcaoCorreta = estado.questaoAtual.options.find((opcao) => opcao.key === alternativaCorreta);
      const textoCorreto = opcaoCorreta ? opcaoCorreta.text : "";
      ui.quizFeedback.textContent = `${sorteia(MSG_ERRO)} Correta: ${alternativaCorreta}) ${textoCorreto}`;
    }
    ui.quizFeedback.classList.remove("show");
    void ui.quizFeedback.offsetWidth;
    ui.quizFeedback.classList.add("show");

    estado.timer = window.setTimeout(() => {
      estado.indice += 1;
      renderizarQuestao();
    }, TEMPO_AVANCAR_MS);
  }

  function finalizarQuiz() {
    const total = estado.fila.length;
    const percentual = total > 0 ? Math.round((estado.pontos / total) * 100) : 0;

    ui.resultadoModo.textContent =
      estado.modoAtual?.type === "all"
        ? "Modo: Tudo misturado"
        : `Modo: ${ROTULOS_MATERIA[estado.modoAtual?.subject] || estado.modoAtual?.subject || ""}`;
    ui.resultadoScore.textContent = `Você acertou ${estado.pontos} de ${total} (${percentual}%).`;
    ui.resultadoNota.textContent = resumoResultado(percentual);

    mostrarTela("result");
  }

  function abrirConfiguracoes(origem) {
    estado.telaRetorno = origem || estado.telaAtual || "home";
    atualizarVisualConfiguracoes();
    mostrarTela("settings");
  }

  function fecharConfiguracoes() {
    const destino =
      estado.telaRetorno && estado.telaRetorno !== "settings" ? estado.telaRetorno : "home";
    mostrarTela(destino);
  }

  function atualizarVisualConfiguracoes() {
    const mapa = {
      "on-light": "recursos/settings-default.png",
      "on-dark": "recursos/settings-dark.png",
      "off-light": "recursos/settings-muted.png",
      "off-dark": "recursos/settings-muted-dark.png",
    };

    const chave = `${estado.somLigado ? "on" : "off"}-${estado.temaEscuro ? "dark" : "light"}`;
    if (ui.configFundo) {
      ui.configFundo.src = mapa[chave];
    }

    if (ui.configStatus) {
      ui.configStatus.textContent = `Som: ${estado.somLigado ? "ligado" : "desligado"} | Tema: ${
        estado.temaEscuro ? "escuro" : "claro"
      }`;
    }
  }

  function aplicarTema() {
    document.body.classList.toggle("dark-theme", estado.temaEscuro);
  }

  function mostrarTela(nomeTela) {
    Object.keys(telas).forEach((chave) => {
      const tela = telas[chave];
      if (tela) {
        tela.classList.toggle("active", chave === nomeTela);
      }
    });
    estado.telaAtual = nomeTela;
  }

  function abrirPainelSobre() {
    if (!ui.modalSobre) {
      return;
    }
    ui.modalSobre.classList.add("active");
    ui.modalSobre.setAttribute("aria-hidden", "false");
  }

  function fecharPainelSobre() {
    if (!ui.modalSobre) {
      return;
    }
    ui.modalSobre.classList.remove("active");
    ui.modalSobre.setAttribute("aria-hidden", "true");
  }

  function pararFluxoQuiz() {
    if (estado.timer) {
      window.clearTimeout(estado.timer);
      estado.timer = null;
    }
    estado.bloqueado = false;
  }

  function embaralhar(lista) {
    for (let i = lista.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  function sorteia(lista) {
    return lista[Math.floor(Math.random() * lista.length)];
  }

  function resumoResultado(percentual) {
    if (percentual >= 90) {
      return "Excelente resultado. Você dominou esse bloco.";
    }
    if (percentual >= 70) {
      return "Muito bom. Está bem afiado.";
    }
    if (percentual >= 50) {
      return "Bom começo. Com mais uma rodada você sobe isso.";
    }
    return "Vale revisar e tentar de novo.";
  }

  function cliqueUI() {
    tocarSom("tap");
  }

  function tocarSom(tipo) {
    if (!estado.somLigado) {
      return;
    }

    const AudioContextNativo = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextNativo) {
      return;
    }

    if (!audioCtx) {
      audioCtx = new AudioContextNativo();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const mapa = {
      tap: { freq: 640, duration: 0.04, type: "sine", gain: 0.07 },
      good: { freq: 940, duration: 0.1, type: "triangle", gain: 0.09 },
      bad: { freq: 240, duration: 0.13, type: "square", gain: 0.07 },
    };

    const conf = mapa[tipo] || mapa.tap;
    const agora = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = conf.type;
    osc.frequency.value = conf.freq;
    gain.gain.setValueAtTime(0.0001, agora);
    gain.gain.exponentialRampToValueAtTime(conf.gain, agora + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, agora + conf.duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(agora);
    osc.stop(agora + conf.duration + 0.01);
  }

  function carregarConfiguracoes() {
    try {
      const salvo = JSON.parse(window.localStorage.getItem(CHAVE_CONFIG) || "{}");
      if (typeof salvo.somLigado === "boolean") {
        estado.somLigado = salvo.somLigado;
      }
      if (typeof salvo.soundOn === "boolean") {
        estado.somLigado = salvo.soundOn;
      }
      if (typeof salvo.temaEscuro === "boolean") {
        estado.temaEscuro = salvo.temaEscuro;
      }
      if (typeof salvo.darkTheme === "boolean") {
        estado.temaEscuro = salvo.darkTheme;
      }
    } catch (_erro) {
      // Usa padrão.
    }
  }

  function salvarConfiguracoes() {
    const payload = {
      somLigado: estado.somLigado,
      temaEscuro: estado.temaEscuro,
      soundOn: estado.somLigado,
      darkTheme: estado.temaEscuro,
    };
    window.localStorage.setItem(CHAVE_CONFIG, JSON.stringify(payload));
  }

  function carregarHistorico() {
    try {
      const salvo = JSON.parse(window.localStorage.getItem(CHAVE_HISTORICO) || "{}");
      if (salvo && typeof salvo === "object") {
        estado.historicoQuestoes = salvo;
      }
    } catch (_erro) {
      estado.historicoQuestoes = {};
    }
  }

  function salvarHistorico() {
    window.localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(estado.historicoQuestoes));
  }

  function porId(id) {
    return document.getElementById(id);
  }

  function ligarClique(id, callback) {
    const elemento = porId(id);
    if (elemento) {
      elemento.addEventListener("click", callback);
    }
  }
})();
