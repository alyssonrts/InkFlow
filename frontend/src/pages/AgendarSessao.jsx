import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { mensagemDeErro } from '../services/api.js'
import { listarPedidos } from '../services/orcamentoService.js'
import { listarTatuadores } from '../services/tatuadorService.js'
import { listarSalas, listarSessoes, consultarDisponibilidade, consultarDisponibilidadeMensal, agendarSessao } from '../services/agendamentoService.js'

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

function dataISO(data) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

function domingo(data) {
  return new Date(`${data}T12:00:00`).getDay() === 0
}

function formatarHorario(dataHora) {
  return dataHora.slice(11, 16)
}

function formatarData(data) {
  return new Date(`${data}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

export default function AgendarSessao() {
  const { projetoId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const retoque = searchParams.get('retoque') === 'true'
  const hoje = dataISO(new Date())
  const [projeto, setProjeto] = useState(null)
  const [tatuador, setTatuador] = useState(null)
  const [salas, setSalas] = useState([])
  const [sessoes, setSessoes] = useState([])
  const [salaId, setSalaId] = useState(null)
  const [dataSelecionada, setDataSelecionada] = useState('')
  const [horarios, setHorarios] = useState([])
  const [horarioSelecionado, setHorarioSelecionado] = useState(null)
  const [mesAtual, setMesAtual] = useState(() => {
    const agora = new Date()
    return new Date(agora.getFullYear(), agora.getMonth(), 1)
  })
  const [carregando, setCarregando] = useState(true)
  const [carregandoHorarios, setCarregandoHorarios] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [erroHorarios, setErroHorarios] = useState('')
  const [erroAgendamento, setErroAgendamento] = useState('')
  const [atualizacao, setAtualizacao] = useState(0)
  const [consultaMensal, setConsultaMensal] = useState(null)
  const mesConsulta = dataISO(mesAtual).slice(0, 7)
  const chaveMensal = `${projetoId}:${projeto?.id}:${salaId}:${mesConsulta}:${atualizacao}:${retoque}`
  const mensalAtual = consultaMensal?.chave === chaveMensal ? consultaMensal : null
  const diasDisponiveis = mensalAtual?.dias ?? []
  const erroMensal = mensalAtual?.erro ?? ''
  const carregandoMes = Boolean(projeto && salaId && !mensalAtual)

  // Consultar a disponibilidade real do mês e ignorar respostas antigas.
  useEffect(() => {
    let ativo = true
    if (!projeto || !salaId || Number(projeto.id) !== Number(projetoId)) return
    consultarDisponibilidadeMensal(projeto.id, salaId, mesConsulta, retoque)
      .then(dias => {
        if (ativo) setConsultaMensal({ chave: chaveMensal, dias: dias ?? [], erro: '' })
      })
      .catch(e => {
        if (ativo) setConsultaMensal({ chave: chaveMensal, dias: [], erro: mensagemDeErro(e) })
      })
    return () => { ativo = false }
  }, [projeto, projetoId, salaId, mesConsulta, chaveMensal, retoque])

  // Carregar os dados reais do projeto e do estúdio.
  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setErro('')
    setProjeto(null)
    setTatuador(null)
    setSalas([])
    setSessoes([])
    setSalaId(null)
    setDataSelecionada('')
    setHorarios([])
    setHorarioSelecionado(null)
    setErroHorarios('')
    setErroAgendamento('')
    async function carregarDados() {
      try {
        const [pedidos, profissionais, salasCadastradas, sessoesCadastradas] = await Promise.all([
          listarPedidos(), listarTatuadores(), listarSalas(), listarSessoes(),
        ])
        if (!ativo) return
        const encontrado = pedidos.find(p => Number(p.id) === Number(projetoId))
        if (!encontrado) {
          setErro('Projeto não encontrado.')
          return
        }
        if (
            !(retoque ? ['EM_GARANTIA'] : ['APROVADO', 'APTO_A_AGENDAR']).includes(encontrado.status) ||
            encontrado.valorAprovado !== true ||
            encontrado.desenhoAprovado !== true
          ) {
            setErro(retoque ? 'Este projeto não possui garantia ativa.' : 'Este projeto não está apto para agendamento.')
            return
          }
        if (retoque && sessoesCadastradas.some(s => Number(s.idProjeto) === Number(projetoId) && s.retoque && s.status === 'AGENDADA')) {
          setErro('Já existe um retoque agendado para este projeto.')
          return
        }
        const profissional = profissionais.find(t => Number(t.id) === Number(encontrado.tatuadorId))
        if (!profissional || !profissional.ativo) {
          setErro('O tatuador responsável não está disponível.')
          return
        }
        const permitidas = salasCadastradas.filter(sala => sala.ativa && (
          Number(sala.id) === Number(profissional.salaId) || sala.tipo === 'COMPARTILHADA'
        )).sort((a, b) => Number(Number(b.id) === Number(profissional.salaId)) - Number(Number(a.id) === Number(profissional.salaId)))
        const salaPadrao = permitidas.find(sala => Number(sala.id) === Number(profissional.salaId))
        setProjeto(encontrado)
        setTatuador(profissional)
        setSalas(permitidas)
        setSessoes(sessoesCadastradas.filter(sessao => Number(sessao.idProjeto) === Number(projetoId)))
        setSalaId(salaPadrao?.id ?? permitidas[0]?.id ?? null)
        if (permitidas.length === 0) setErro('Nenhuma sala está disponível para este projeto.')
      } catch (e) {
        if (ativo) setErro(mensagemDeErro(e))
      } finally {
        if (ativo) setCarregando(false)
      }
    }
    carregarDados()
    return () => { ativo = false }
  }, [projetoId, retoque])

  // Consultar novamente sempre que a data ou a sala mudar.
  useEffect(() => {
    let ativo = true
    setHorarios([])
    setHorarioSelecionado(null)
    setErroHorarios('')
    setCarregandoHorarios(false)
    if (!projeto || !salaId || !dataSelecionada || domingo(dataSelecionada)) return
    setCarregandoHorarios(true)
    consultarDisponibilidade(projeto.id, salaId, dataSelecionada, retoque)
      .then(resultado => { if (ativo) setHorarios(resultado ?? []) })
      .catch(e => { if (ativo) setErroHorarios(mensagemDeErro(e)) })
      .finally(() => { if (ativo) setCarregandoHorarios(false) })
    return () => { ativo = false }
  }, [projeto, salaId, dataSelecionada, atualizacao, retoque])

  const ano = mesAtual.getFullYear()
  const mes = mesAtual.getMonth()
  const primeiroDia = new Date(ano, mes, 1).getDay()
  const quantidadeDias = new Date(ano, mes + 1, 0).getDate()
  const diasCalendario = [...Array(primeiroDia).fill(null), ...Array.from({ length: quantidadeDias }, (_, indice) => indice + 1)]
  const nomeMes = mesAtual.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const mesAnteriorPermitido = ano > new Date().getFullYear() || (ano === new Date().getFullYear() && mes > new Date().getMonth())
  const sessoesNormais = sessoes.filter(sessao => !sessao.retoque && sessao.status !== 'CANCELADA')
  const numeroSessao = sessoesNormais.length + 1

  function mudarMes(direcao) {
    setConsultaMensal(null)
    setDataSelecionada('')
    setHorarios([])
    setHorarioSelecionado(null)
    setErroAgendamento('')
    setMesAtual(anterior => new Date(anterior.getFullYear(), anterior.getMonth() + direcao, 1))
  }

  function selecionarData(dia) {
    const data = dataISO(new Date(ano, mes, dia))
    if (data < hoje || domingo(data) || salvando || data === dataSelecionada || !diasDisponiveis.includes(data)) return
    setHorarios([])
    setHorarioSelecionado(null)
    setErroAgendamento('')
    setDataSelecionada(data)
  }

  function selecionarSala(id) {
    if (Number(id) === Number(salaId)) return
    setConsultaMensal(null)
    setDataSelecionada('')
    setHorarios([])
    setHorarioSelecionado(null)
    setErroAgendamento('')
    setSalaId(id)
  }

  async function confirmarAgendamento() {
    if (!projeto || !salaId || !dataSelecionada || domingo(dataSelecionada) || !horarioSelecionado || salvando || carregandoHorarios) return
    const confirmar = window.confirm(
      `Confirmar ${retoque ? "o retoque gratuito" : "a sessão"} em ${formatarData(dataSelecionada)}, ` +
      `às ${formatarHorario(horarioSelecionado.dataHoraInicio)}?`
    )
    if (!confirmar) return
    setSalvando(true)
    setErroAgendamento('')
    try {
      await agendarSessao({
        projetoId: projeto.id,
        salaId: Number(salaId),
        dataHoraInicio: horarioSelecionado.dataHoraInicio,
        observacoes: null,
        retoque,
      })

      window.alert(retoque ? 'Retoque agendado com sucesso!' : 'Sessão agendada com sucesso!')

      navigate('/cliente', { replace: true })

    } catch (e) {
      setErroAgendamento(mensagemDeErro(e))
      setHorarioSelecionado(null)

      // Atualizar os horários caso outro agendamento
      // tenha ocupado o intervalo selecionado.
      setAtualizacao(anterior => anterior + 1)

    } finally {
      setSalvando(false)
    }
  }

  if (carregando) {
    return (
      <p className="text-neutral-400">
        Carregando dados do agendamento...
      </p>
    )
  }

  if (erro || !projeto) {
    return (
      <section className="space-y-4">
        <h1 className="text-3xl font-bold">
          {retoque ? 'Agendar retoque' : 'Agendar sessão'}
        </h1>

        <p role="alert" className="text-red-400">
          {erro || 'Projeto não encontrado.'}
        </p>

        <Link
          to="/cliente"
          className="text-orange-400 hover:underline"
        >
          Voltar para meus projetos
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-5">

      {/* Cabeçalho da página */}
      <div>
        <Link
          to="/cliente"
          className="text-sm text-neutral-400 hover:text-orange-400"
        >
          ← Voltar para meus projetos
        </Link>

        <h1 className="mt-3 text-3xl font-bold">
          {retoque ? 'Agendar retoque' : 'Agendar sessão'}
        </h1>

        <p className="mt-2 text-neutral-400">
          {projeto.descricao}
          {' · '}
          {retoque ? 'Retoque gratuito em garantia' : `Sessão ${numeroSessao} de ${projeto.sessoesEstimadas}`}
        </p>

        <p className="mt-1 text-sm text-neutral-400">
          {tatuador?.nome}
          {' · '}
          {retoque ? '60 minutos por retoque' : `${projeto.duracaoSessaoMinutos} minutos por sessão`}
        </p>
      </div>

      {/* Informações sobre a liberação do agendamento */}
      <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4">
        <p className="font-semibold text-green-400">
          {retoque ? 'Retoque em garantia — R$ 0,00' : 'Projeto aprovado para agendamento'}
        </p>

        <p className="mt-1 text-sm text-neutral-300">
          {retoque ? 'As datas disponíveis respeitam a cicatrização, o prazo da garantia e a disponibilidade do estúdio. O retoque não altera o número de sessões normais.' : 'Os horários serão consultados conforme a disponibilidade do cliente, do tatuador e da sala, respeitando as regras de agendamento do estúdio.'}
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">

        {/* Calendário mensal */}
        <div className="min-w-0 rounded-lg border border-neutral-800 bg-neutral-900 p-5">

          <div className="mb-5 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Mês anterior"
              disabled={!mesAnteriorPermitido || salvando}
              onClick={() => mudarMes(-1)}
              className="rounded border border-neutral-700 px-3 py-2 hover:bg-neutral-800 disabled:opacity-30"
            >
              ‹
            </button>

            <h2 className="text-lg font-semibold capitalize">
              {nomeMes}
            </h2>

            <button
              type="button"
              aria-label="Próximo mês"
              disabled={salvando}
              onClick={() => mudarMes(1)}
              className="rounded border border-neutral-700 px-3 py-2 hover:bg-neutral-800 disabled:opacity-30"
            >
              ›
            </button>
          </div>

          {carregandoMes && <p role="status" className="mb-3 text-sm text-neutral-400">Consultando disponibilidade do mês...</p>}
          {erroMensal && (
            <div role="alert" className="mb-3 rounded border border-red-500/30 p-3 text-sm text-red-400">
              <p>{erroMensal}</p>
              <button type="button" disabled={salvando} className="mt-2 underline" onClick={() => setAtualizacao(a => a + 1)}>Tentar novamente</button>
            </div>
          )}
          {mensalAtual && !erroMensal && diasDisponiveis.length === 0 && (
            <p className="mb-3 text-sm text-neutral-400">Nenhuma data disponível neste mês para esta sala.</p>
          )}
          <div className="grid grid-cols-7 gap-1 text-center">

            {DIAS_SEMANA.map((dia, indice) => (
              <span
                key={`semana-${indice}`}
                className="py-2 text-sm font-semibold text-neutral-500"
              >
                {dia}
              </span>
            ))}

            {diasCalendario.map((dia, indice) => {
              if (dia === null) {
                return <div key={`vazio-${indice}`} />
              }

              const data = dataISO(new Date(ano, mes, dia))
              const passado = data < hoje
              const fechado = domingo(data)
              const disponivel = !passado && !fechado && diasDisponiveis.includes(data)
              const selecionado = data === dataSelecionada

              return (
                <button
                  key={data}
                  type="button"
                  aria-label={`${formatarData(data)}${disponivel ? ", disponível" : ""}`}
                  aria-pressed={selecionado}
                  disabled={!disponivel || salvando}
                  title={fechado ? "Domingo: fechado" : disponivel ? "Horários disponíveis" : carregandoMes || erroMensal ? "Disponibilidade não confirmada" : "Sem horários disponíveis"}
                  onClick={() => selecionarData(dia)}
                  className={`relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-md border text-sm transition ${
                    selecionado
                      ? 'border-orange-500 bg-orange-500 font-bold text-neutral-950'
                      : !disponivel
                        ? 'border-transparent text-neutral-600'
                        : 'border-neutral-800 bg-neutral-800/40 hover:border-orange-500'
                  } disabled:cursor-not-allowed`}
                >
                  {dia}
                  {disponivel && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-green-500" />}
                </button>
              )
            })}
          </div>

          <div className="mt-5 space-y-2 border-t border-neutral-800 pt-4 text-sm text-neutral-400">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-green-500" />
              Dia com horários disponíveis
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-orange-500" />
              Data selecionada
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-neutral-600" />
              Data passada ou sem disponibilidade
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-neutral-600" />
              Domingo: fechado
            </div>

            <p className="pt-2 text-xs">
              Selecione uma data para consultar os horários disponíveis.
            </p>
          </div>
        </div>

        {/* Seleção de sala e horários */}
        <div className="min-w-0 space-y-5 rounded-lg border border-neutral-800 bg-neutral-900 p-5">

          <div>
            <h2 className="text-lg font-bold capitalize">
              {dataSelecionada
                ? formatarData(dataSelecionada)
                : 'Selecione uma data'}
            </h2>

            <p className="mt-1 text-sm text-neutral-400">
              Horários com cliente, tatuador e sala livres.
            </p>
          </div>

          {/* Salas permitidas */}
          <fieldset className="space-y-3">
            <legend className="mb-2 font-semibold">
              Sala
            </legend>

            {salas.map(sala => (
              <label
                key={sala.id}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${
                  Number(salaId) === Number(sala.id)
                    ? 'border-orange-500 bg-orange-500/10'
                    : 'border-neutral-700 hover:bg-neutral-800'
                }`}
              >
                <input
                  type="radio"
                  name="sala"
                  checked={Number(salaId) === Number(sala.id)}
                  disabled={salvando}
                  onChange={() => selecionarSala(sala.id)}
                  className="accent-orange-500"
                />

                <span>
                  <span className="block font-semibold">
                    {sala.nome}
                  </span>

                  <span className="text-sm text-neutral-400">
                    {sala.tipo === 'EXCLUSIVA'
                      ? `Exclusiva de ${tatuador?.nome}`
                      : 'Compartilhada'}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>

          {/* Horários disponíveis */}
          <div className="space-y-3">
            <h3 className="font-semibold">
              Horários disponíveis
            </h3>

            {!dataSelecionada && (
              <p className="rounded border border-neutral-800 p-4 text-sm text-neutral-400">
                Escolha uma data no calendário.
              </p>
            )}

            {carregandoHorarios && (
              <p className="text-sm text-neutral-400">
                Consultando horários...
              </p>
            )}

            {erroHorarios && (
              <p
                role="alert"
                className="rounded border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
              >
                {erroHorarios}
              </p>
            )}

            {dataSelecionada &&
              !carregandoHorarios &&
              !erroHorarios &&
              horarios.length === 0 && (
                <p className="rounded border border-neutral-700 p-4 text-sm text-neutral-400">
                  Nenhum horário disponível nesta data.
                  Escolha outra data ou sala.
                </p>
              )}

            <div className="max-h-80 space-y-2 overflow-y-auto">

              {horarios.map(horario => {
                const selecionado =
                  horarioSelecionado?.dataHoraInicio ===
                  horario.dataHoraInicio

                return (
                  <button
                    key={horario.dataHoraInicio}
                    type="button"
                    aria-pressed={selecionado}
                    disabled={salvando}
                    onClick={() => {
                      setHorarioSelecionado(horario)
                      setErroAgendamento('')
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left ${
                      selecionado
                        ? 'border-orange-500 bg-orange-500/10'
                        : 'border-neutral-700 bg-neutral-800/40 hover:border-orange-500'
                    }`}
                  >
                    <span>
                      <span className="block font-semibold">
                        {formatarHorario(horario.dataHoraInicio)}
                        {' – '}
                        {formatarHorario(horario.dataHoraFim)}
                      </span>

                      <span className="text-xs text-green-400">
                        Cliente, tatuador e sala livres
                      </span>
                    </span>

                    <span className="text-xs font-semibold text-orange-400">
                      {selecionado ? 'Selecionado' : 'Escolher'}
                    </span>
                  </button>
                )
              })}

            </div>
          </div>

          {erroAgendamento && (
            <p
              role="alert"
              className="rounded border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {erroAgendamento}
            </p>
          )}

          {/* Confirmação */}
          <button
            type="button"
            disabled={
              !horarioSelecionado ||
              domingo(dataSelecionada) ||
              !salaId ||
              salvando ||
              carregandoHorarios
            }
            onClick={confirmarAgendamento}
            className="w-full rounded-lg bg-orange-500 px-4 py-3 font-bold text-neutral-950 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {salvando
              ? 'Confirmando agendamento...'
              : retoque ? 'Confirmar retoque gratuito' : 'Confirmar agendamento'}
          </button>

        </div>
      </div>
    </section>
  )
}