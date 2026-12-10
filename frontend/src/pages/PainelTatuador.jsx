import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { listarSessoes } from '../services/agendamentoService.js'
import { listarPedidos } from '../services/orcamentoService.js'
import { mensagemDeErro } from '../services/api.js'

const FUSO = 'America/Recife'
function podeRegistrarSessao(sessao) {
  const agora = new Intl.DateTimeFormat('sv-SE', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date())
    .replace(' ', 'T')

  return (
    sessao.status === 'AGENDADA' &&
    Boolean(sessao.dataHoraInicio) &&
    sessao.dataHoraInicio <= agora
  )
}

function dataHoje() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const obter = (tipo) =>
    partes.find((parte) => parte.type === tipo)?.value

  return `${obter('year')}-${obter('month')}-${obter('day')}`
}

function formatarData(data) {
  if (!data) return ''

  return new Date(`${data}T12:00:00`).toLocaleDateString(
    'pt-BR',
    {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }
  )
}

function formatarHorario(dataHora) {
  return dataHora?.slice(11, 16) || '--:--'
}

function situacaoSessao(sessao) {
  if (sessao.status === 'REALIZADA') {
    return {
      texto: 'Concluída',
      classe: 'border-green-800 bg-green-950 text-green-300',
    }
  }

  if (sessao.status === 'CANCELADA') {
    return {
      texto: 'Cancelada',
      classe: 'border-red-800 bg-red-950 text-red-300',
    }
  }

  if (sessao.status === 'AGENDADA') {
    return {
      texto: 'Agendada',
      classe: 'border-orange-800 bg-orange-950 text-orange-300',
    }
  }

  return {
    texto: sessao.status,
    classe: 'border-neutral-700 bg-neutral-800 text-neutral-300',
  }
}

export default function PainelTatuador() {
  const { usuario } = useAuth()

  const [pedidos, setPedidos] = useState([])
  const [sessoes, setSessoes] = useState([])
  const [dataSelecionada, setDataSelecionada] = useState(dataHoje)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [atualizacao, setAtualizacao] = useState(0)

  useEffect(() => {
    let ativo = true

    async function carregarPainel() {
      setCarregando(true)
      setErro('')

      try {
        const [pedidosRecebidos, sessoesRecebidas] =
          await Promise.all([
            listarPedidos(),
            listarSessoes(),
          ])

        if (!ativo) return

        setPedidos(pedidosRecebidos || [])
        setSessoes(sessoesRecebidas || [])
      } catch (e) {
        if (ativo) {
          setErro(
            mensagemDeErro(e) ||
              'Não foi possível carregar o painel.'
          )
        }
      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    carregarPainel()

    return () => {
      ativo = false
    }
  }, [atualizacao])

  const pedidosPendentes = pedidos
    .filter((pedido) => pedido.valorTotal == null)
    .sort((a, b) =>
      (a.dataAbertura || '').localeCompare(
        b.dataAbertura || ''
      )
    )

  const sessoesDoDia = sessoes
    .filter(
      (sessao) =>
        sessao.dataHoraInicio?.slice(0, 10) ===
        dataSelecionada
    )
    .sort((a, b) =>
      a.dataHoraInicio.localeCompare(b.dataHoraInicio)
    )

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Painel do tatuador
          </h1>

          <p className="mt-1 text-sm capitalize text-neutral-400">
            {formatarData(dataHoje())}
          </p>

          <p className="mt-1 text-sm text-neutral-400">
            Olá, {usuario.nome}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAtualizacao((valor) => valor + 1)}
          disabled={carregando}
          className="rounded-md border border-neutral-700 px-4 py-2 text-sm text-neutral-300 transition hover:border-orange-500 hover:text-orange-400 disabled:opacity-50"
        >
          Atualizar painel
        </button>
      </div>

      {carregando && (
        <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-6 text-neutral-400">
          Carregando painel do tatuador...
        </div>
      )}

      {!carregando && erro && (
        <div
          role="alert"
          className="rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-300"
        >
          {erro}
        </div>
      )}

      {!carregando && !erro && (
        <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
          {/* Pedidos aguardando resposta */}
          <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-5">
            <div className="mb-5 flex items-center gap-3">
              <h2 className="text-lg font-semibold">
                Pedidos aguardando resposta
              </h2>

              <span className="rounded-full border border-orange-800 bg-orange-950 px-2.5 py-1 text-xs font-bold text-orange-300">
                {pedidosPendentes.length}
              </span>
            </div>

            {pedidosPendentes.length === 0 ? (
              <div className="rounded-md border border-dashed border-neutral-700 p-8 text-center">
                <p className="font-medium text-neutral-300">
                  Nenhum pedido aguardando resposta
                </p>

                <p className="mt-2 text-sm text-neutral-500">
                  Novos pedidos de orçamento aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-700 text-xs uppercase text-neutral-500">
                      <th className="px-2 py-3">Cliente</th>
                      <th className="px-2 py-3">Descrição</th>
                      <th className="px-2 py-3">Região</th>
                      <th className="px-2 py-3">Ação</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pedidosPendentes.slice(0, 5).map((pedido) => (
                      <tr
                        key={pedido.id}
                        className="border-b border-neutral-800"
                      >
                        <td className="px-2 py-4 font-medium text-neutral-200">
                          {pedido.clienteNome}
                        </td>

                        <td className="px-2 py-4 text-neutral-300">
                          {pedido.descricao}
                        </td>

                        <td className="px-2 py-4 text-neutral-400">
                          {pedido.regiaoCorpo}
                        </td>

                        <td className="px-2 py-4">
                          <Link
                            to="/tatuador/pedidos-de-orcamento"
                            className="inline-block rounded-md border border-orange-700 px-3 py-2 text-xs font-semibold text-orange-400 transition hover:bg-orange-950"
                          >
                            Responder
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="mt-5 text-xs text-neutral-500">
              Os pedidos mais antigos aparecem primeiro.
            </p>

            <Link
              to="/tatuador/pedidos-de-orcamento"
              className="mt-3 inline-block text-sm font-semibold text-orange-400 hover:text-orange-300"
            >
              Ver todos os pedidos
            </Link>
          </section>

          {/* Agenda do tatuador */}
          <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-5">
            <h2 className="text-lg font-semibold">
              {dataSelecionada === dataHoje()
                ? 'Agenda de hoje'
                : 'Agenda do dia'}
            </h2>

            <div className="my-4 flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label="Data da agenda"
                value={dataSelecionada}
                onChange={(e) => {
                  if (e.target.value) {
                    setDataSelecionada(e.target.value)
                  }
                }}
                className="min-w-0 flex-1 rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-200 [color-scheme:dark]"
              />

              <button
                type="button"
                onClick={() => setDataSelecionada(dataHoje())}
                className="rounded-md border border-neutral-700 px-3 py-2 text-sm hover:border-orange-500"
              >
                Hoje
              </button>
            </div>

            <p className="mb-4 text-xs capitalize text-neutral-500">
              {formatarData(dataSelecionada)}
            </p>

            {sessoesDoDia.length === 0 ? (
              <div className="rounded-md border border-dashed border-neutral-700 p-6 text-center">
                <p className="text-sm font-medium text-neutral-300">
                  Nenhuma sessão nesta data
                </p>

                <p className="mt-2 text-xs text-neutral-500">
                  Selecione outra data para consultar a agenda.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessoesDoDia.map((sessao) => {
                  const situacao = situacaoSessao(sessao)

                  return (
                    <article
                      key={sessao.idSessao}
                      className="rounded-lg border border-neutral-700 bg-neutral-950 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-neutral-100">
                          {formatarHorario(sessao.dataHoraInicio)}
                          {' – '}
                          {formatarHorario(sessao.dataHoraFim)}
                        </p>

                        <span
                          className={`rounded-full border px-2 py-1 text-xs font-semibold ${situacao.classe}`}
                        >
                          {situacao.texto}
                        </span>
                      </div>

                      <p className="mt-3 text-sm font-semibold text-neutral-200">
                        {sessao.nomeCliente}
                      </p>

                      <p className="mt-1 text-sm text-neutral-400">
                        {sessao.descricaoProjeto}
                      </p>

                      <p className="mt-3 text-xs text-neutral-500">
                        {sessao.nomeSala}
                        {' · '}
                        Sessão #{sessao.idSessao}
                      </p>

                      {sessao.retoque && (
                        <p className="mt-2 text-xs font-medium text-orange-400">
                          Sessão de retoque
                        </p>
                      )}

                      {sessao.observacoes && (
                        <p className="mt-3 text-xs text-neutral-400">
                          {sessao.observacoes}
                        </p>
                      )}

                      {sessao.status === 'AGENDADA' && (
                      podeRegistrarSessao(sessao) ? (
                      <Link
                      to={`/tatuador/sessoes/${sessao.idSessao}/registrar`}
                      className="mt-4 inline-block rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-orange-400"
                      >
                       {sessao.retoque ? 'Registrar retoque' : 'Registrar sessão'}
                      </Link>
                      ) : (
                      <button
                      type="button"
                      disabled
                      title="Disponível a partir do horário agendado"
                      className="mt-4 cursor-not-allowed rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-neutral-950 opacity-40"
                      >
                       {sessao.retoque ? 'Registrar retoque' : 'Registrar sessão'}
                      </button>
                      )
                      )}
                    </article>
                  )
                })}
              </div>
            )}

            <div className="mt-5 border-t border-neutral-800 pt-4 text-xs text-neutral-500">
              {sessoesDoDia.length}{' '}
              {sessoesDoDia.length === 1
                ? 'sessão encontrada'
                : 'sessões encontradas'}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}