import { useEffect, useState } from 'react'
import {
  listarPedidos,
  concluirProjeto
} from '../services/orcamentoService'
import {
  listarSessoes
} from '../services/agendamentoService'
import { mensagemDeErro } from '../services/api'

const filtros = [
  'Todos',
  'Em andamento',
  'Em garantia',
  'Concluídos'
]

const estadosAndamento = [
  'APROVADO',
  'SESSAO_AGENDADA',
  'EM_CICATRIZACAO',
  'APTO_A_AGENDAR'
]

function formatarData(data) {
  if (!data) return '—'

  return new Date(
    `${data.slice(0, 10)}T12:00:00`
  ).toLocaleDateString('pt-BR')
}

function obterEstado(projeto, pronto) {
  if (pronto) return 'Pronto para concluir'

  const estados = {
    APROVADO: 'Aguardando agendamento',
    SESSAO_AGENDADA: 'Sessão agendada',
    EM_CICATRIZACAO: 'Em cicatrização',
    APTO_A_AGENDAR: 'Apto a agendar',
    EM_GARANTIA: 'Em garantia',
    CONCLUIDO: 'Concluído'
  }

  return estados[projeto.status] || projeto.status
}

function estiloEstado(projeto, pronto) {
  if (pronto) {
    return 'border-green-500/30 bg-green-500/10 text-green-400'
  }

  switch (projeto.status) {
    case 'EM_CICATRIZACAO':
      return 'border-orange-500/30 bg-orange-500/10 text-orange-400'

    case 'SESSAO_AGENDADA':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-400'

    case 'EM_GARANTIA':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-400'

    case 'APTO_A_AGENDAR':
    case 'APROVADO':
      return 'border-green-500/30 bg-green-500/10 text-green-400'

    default:
      return 'border-neutral-700 bg-neutral-800 text-neutral-300'
  }
}

export default function MeusProjetosTatuador() {
  const [projetos, setProjetos] = useState([])
  const [sessoes, setSessoes] = useState([])
  const [filtro, setFiltro] = useState('Todos')
  const [selecionado, setSelecionado] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [concluindo, setConcluindo] = useState(null)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function carregar() {
    setCarregando(true)
    setErro('')

    try {
      const [pedidos, agenda] = await Promise.all([
        listarPedidos(),
        listarSessoes()
      ])

      setProjetos(pedidos || [])
      setSessoes(agenda || [])
    } catch (e) {
      setErro(
        mensagemDeErro(e, 'Não foi possível carregar os projetos.')
      )
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  const projetosValidos = projetos.filter(p =>
    [
      ...estadosAndamento,
      'EM_GARANTIA',
      'CONCLUIDO'
    ].includes(p.status)
  )

  const projetosFiltrados = projetosValidos.filter(p => {
    if (filtro === 'Em andamento') {
      return estadosAndamento.includes(p.status)
    }

    if (filtro === 'Em garantia') {
      return p.status === 'EM_GARANTIA'
    }

    if (filtro === 'Concluídos') {
      return p.status === 'CONCLUIDO'
    }

    return true
  })

  function dadosSessoes(projeto) {
    const lista = sessoes
      .filter(s =>
        Number(s.idProjeto) === Number(projeto.id) &&
        !s.retoque &&
        s.status !== 'CANCELADA'
      )
      .sort((a, b) =>
        a.dataHoraInicio.localeCompare(b.dataHoraInicio)
      )

    const realizadas = lista.filter(
      s => s.status === 'REALIZADA'
    ).length

    const total = Number(projeto.sessoesEstimadas ?? 0)

    const pronto =
      projeto.status === 'EM_CICATRIZACAO' &&
      projeto.valorAprovado === true &&
      projeto.desenhoAprovado === true &&
      total > 0 &&
      realizadas >= total &&
      !lista.some(s => s.status === 'AGENDADA')

    return { lista, realizadas, total, pronto }
  }

  async function confirmarConclusao(projeto) {
    if (concluindo !== null) return

    if (!dadosSessoes(projeto).pronto) return

    const confirmar = window.confirm(
      `Deseja concluir o projeto "${projeto.descricao}"?\n\n` +
      'O período de garantia será iniciado automaticamente.'
    )

    if (!confirmar) return

    setConcluindo(projeto.id)
    setErro('')
    setSucesso('')

    try {
      const resultado = await concluirProjeto(projeto.id)

      setSucesso(
        `Projeto #${projeto.id} concluído com sucesso. ` +
        `Garantia válida até ${formatarData(resultado.dataLimiteGarantia)}.`
      )

      setSelecionado(null)
      await carregar()
    } catch (e) {
      setErro(
        mensagemDeErro(e, 'Não foi possível concluir o projeto.')
      )
    } finally {
      setConcluindo(null)
    }
  }

  const projetoDetalhe = projetosValidos.find(
    p => p.id === selecionado
  )

  return (
    <section className="space-y-6">

      <header>
        <h1 className="text-2xl font-bold">
          Meus projetos
        </h1>

        <p className="mt-1 text-sm text-neutral-400">
          Projetos sob sua responsabilidade.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {filtros.map(item => (
          <button
            key={item}
            type="button"
            onClick={() => setFiltro(item)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
              filtro === item
                ? 'border-orange-500 bg-orange-500 text-neutral-950'
                : 'border-neutral-700 bg-neutral-900 text-neutral-300 hover:border-orange-500'
            }`}
          >
            {item === 'Todos'
              ? `Todos (${projetosValidos.length})`
              : item}
          </button>
        ))}
      </div>

      {erro && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          {erro}

          <button
            type="button"
            onClick={carregar}
            className="ml-3 underline"
          >
            Atualizar
          </button>
        </div>
      )}

      {sucesso && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
          {sucesso}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900">

        {carregando ? (
          <p className="p-6 text-sm text-neutral-400">
            Carregando projetos...
          </p>
        ) : projetosFiltrados.length === 0 ? (
          <p className="p-6 text-sm text-neutral-400">
            Nenhum projeto encontrado neste filtro.
          </p>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[750px] text-left text-sm">

              <thead className="border-b border-neutral-800 bg-neutral-950 text-xs uppercase text-neutral-400">
                <tr>
                  <th className="p-4">Projeto</th>
                  <th className="p-4">Cliente</th>
                  <th className="p-4">Sessões</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4">Ação</th>
                </tr>
              </thead>

              <tbody>
                {projetosFiltrados.map(p => {
                  const {
                    realizadas,
                    total,
                    pronto
                  } = dadosSessoes(p)

                  return (
                    <tr
                      key={p.id}
                      className="border-b border-neutral-800 hover:bg-neutral-800/40"
                    >
                      <td className="max-w-xs p-4">
                        <p className="font-medium">
                          {p.descricao}
                        </p>

                        <p className="mt-1 text-xs text-neutral-500">
                          Projeto #{p.id}
                        </p>
                      </td>

                      <td className="p-4">
                        {p.clienteNome}
                      </td>

                      <td className="p-4">
                        <span className="whitespace-nowrap">
                          {realizadas} de {total}
                        </span>

                        <div className="mt-2 h-1.5 w-20 overflow-hidden rounded-full bg-neutral-700">
                          <div
                            className="h-full rounded-full bg-orange-500"
                            style={{
                              width: `${total > 0
                                ? Math.min(100, realizadas / total * 100)
                                : 0}%`
                            }}
                          />
                        </div>
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${estiloEstado(p, pronto)}`}
                        >
                          {obterEstado(p, pronto)}
                        </span>
                      </td>

                      <td className="p-4">
                        {pronto ? (
                          <button
                            type="button"
                            disabled={concluindo !== null}
                            onClick={() => confirmarConclusao(p)}
                            className="rounded-lg bg-orange-500 px-4 py-2 font-semibold text-neutral-950 hover:bg-orange-400 disabled:opacity-50"
                          >
                            {concluindo === p.id
                              ? 'Concluindo...'
                              : 'Concluir'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelecionado(p.id)}
                            className="rounded-lg border border-neutral-700 px-4 py-2 hover:border-orange-500 hover:text-orange-400"
                          >
                            Ver
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="p-4 text-xs text-neutral-400">
          O botão Concluir aparece quando todas as sessões
          previstas foram realizadas. Ao concluir, o prazo
          de garantia começa automaticamente.
        </p>
      </div>

      {projetoDetalhe && (
        <div className="space-y-5 rounded-lg border border-neutral-800 bg-neutral-900 p-5">

          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">
                {projetoDetalhe.descricao}
              </h2>

              <p className="mt-1 text-sm text-neutral-400">
                Projeto #{projetoDetalhe.id} — {projetoDetalhe.clienteNome}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelecionado(null)}
              className="rounded-lg border border-neutral-700 px-3 py-2 text-sm hover:bg-neutral-800"
            >
              Fechar
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-neutral-800 p-4">
              <p className="text-xs text-neutral-400">
                Região do corpo
              </p>

              <p className="mt-1 font-medium">
                {projetoDetalhe.regiaoCorpo}
              </p>
            </div>

            <div className="rounded-lg bg-neutral-800 p-4">
              <p className="text-xs text-neutral-400">
                Sessões realizadas
              </p>

              <p className="mt-1 font-medium">
                {dadosSessoes(projetoDetalhe).realizadas}
                {' de '}
                {dadosSessoes(projetoDetalhe).total}
              </p>
            </div>

            <div className="rounded-lg bg-neutral-800 p-4">
              <p className="text-xs text-neutral-400">
                Estado
              </p>

              <p className="mt-1 font-medium text-orange-400">
                {obterEstado(
                  projetoDetalhe,
                  dadosSessoes(projetoDetalhe).pronto
                )}
              </p>
            </div>
          </div>

          {projetoDetalhe.status === 'EM_CICATRIZACAO' &&
            projetoDetalhe.dataLibProxima && (
              <div className="rounded-lg border border-orange-500/30 bg-orange-500/5 p-4">
                <p className="text-sm text-orange-400">
                  Liberação da próxima sessão
                </p>

                <p className="mt-1 text-lg font-bold">
                  {formatarData(projetoDetalhe.dataLibProxima)}
                </p>
              </div>
          )}

          {projetoDetalhe.dataInicioGarantia && (
            <div className="rounded-lg border border-purple-500/30 bg-purple-500/5 p-4">

              <h3 className="font-semibold text-purple-400">
                Garantia do projeto
              </h3>

              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-neutral-400">
                    Início da garantia
                  </p>

                  <p className="font-semibold">
                    {formatarData(projetoDetalhe.dataInicioGarantia)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-neutral-400">
                    Término da garantia
                  </p>

                  <p className="font-semibold">
                    {formatarData(projetoDetalhe.dataLimiteGarantia)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="font-semibold">
              Sessões do projeto
            </h3>

            {dadosSessoes(projetoDetalhe).lista.length === 0 ? (
              <p className="text-sm text-neutral-400">
                Nenhuma sessão registrada.
              </p>
            ) : (
              dadosSessoes(projetoDetalhe).lista.map((s, i) => (
                <div
                  key={s.idSessao}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-4"
                >
                  <div>
                    <p className="font-medium">
                      Sessão {i + 1}
                    </p>

                    <p className="mt-1 text-sm text-neutral-400">
                      {formatarData(s.dataHoraInicio)}
                      {' — '}
                      {s.nomeSala}
                    </p>
                  </div>

                  <span className={`text-sm font-medium ${
                    s.status === 'REALIZADA'
                      ? 'text-green-400'
                      : 'text-blue-400'
                  }`}>
                    {s.status === 'REALIZADA'
                      ? 'Realizada'
                      : s.status === 'AGENDADA'
                        ? 'Agendada'
                        : s.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

    </section>
  )
}