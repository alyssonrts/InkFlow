import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { mensagemDeErro } from '../services/api.js'
import { carregarImagem } from '../services/imagemService.js'
import {
  listarPedidos,
  decidirOrcamento
} from '../services/orcamentoService.js'
import { listarSessoes } from '../services/agendamentoService.js'

function LinkImagem({ url, children }) {
  const [imagem, setImagem] = useState(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let ativo = true
    let temporaria = null
    setImagem(null)
    setErro(false)

    carregarImagem(url)
      .then(resultado => {
        if (resultado.startsWith('blob:')) {
          temporaria = resultado
        }
        if (ativo) {
          setImagem({ origem: url, endereco: resultado })
        } else if (temporaria) {
          URL.revokeObjectURL(temporaria)
        }
      })
      .catch(() => {
        if (ativo) setErro(true)
      })

    return () => {
      ativo = false
      if (temporaria) URL.revokeObjectURL(temporaria)
    }
  }, [url])

  if (erro) {
    return <p role="alert" className="text-sm text-red-400">Não foi possível carregar a imagem.</p>
  }

  if (!imagem || imagem.origem !== url) {
    return <p className="text-sm text-neutral-400">Carregando imagem...</p>
  }

  return (
    <a
      href={imagem.endereco}
      target="_blank"
      rel="noopener noreferrer"
      className="text-orange-400 underline"
    >
      {children}
    </a>
  )
}

export default function PainelCliente() {
  const { usuario } = useAuth()

  const [pedidos, setPedidos] = useState([])
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvandoId, setSalvandoId] = useState(null)
  const [decisoes, setDecisoes] = useState({})
  const [sessoes, setSessoes] = useState([])
  const [carregandoSessoes, setCarregandoSessoes] = useState(true)
  const [erroSessoes, setErroSessoes] = useState('')

  useEffect(() => {
    listarPedidos()
      .then(setPedidos)
      .catch(e => setErro(mensagemDeErro(e)))
      .finally(() => setCarregando(false))
  }, [])

  useEffect(() => {
    let ativo = true
    listarSessoes()
      .then(resultado => {
        if (ativo) setSessoes(resultado ?? [])
      })
      .catch(e => {
        if (ativo) setErroSessoes(mensagemDeErro(e))
      })
      .finally(() => {
        if (ativo) setCarregandoSessoes(false)
      })
    return () => { ativo = false }
  }, [])

  function alterarDecisao(id, campo, valor) {
    setDecisoes(anteriores => ({
      ...anteriores,
      [id]: {
        ...anteriores[id],
        [campo]: valor
      }
    }))
  }

  async function enviarDecisao(pedido) {
    const decisao = decisoes[pedido.id]

    if (
      typeof decisao?.valor !== 'boolean' ||
      typeof decisao?.desenho !== 'boolean'
    ) {
      setErro('Escolha uma opção para o valor e para o desenho.')
      return
    }

    const confirmar = window.confirm(
      'Deseja confirmar as duas decisões? ' +
      'Depois de enviadas, elas não poderão ser alteradas.'
    )

    if (!confirmar) return

    setErro('')
    setSucesso('')
    setSalvandoId(pedido.id)

    try {
      const atualizado = await decidirOrcamento(
        pedido.id,
        decisao.valor,
        decisao.desenho
      )

      setPedidos(anteriores =>
        anteriores.map(p =>
          p.id === pedido.id ? atualizado : p
        )
      )

      setSucesso('Decisão registrada com sucesso!')
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setSalvandoId(null)
    }
  }

  function situacao(valor) {
    if (valor === true) return 'Aprovado'
    if (valor === false) return 'Recusado'
    return 'Pendente'
  }

  function formatarData(data) {
    return data ? new Date(data).toLocaleString('pt-BR') : '—'
  }

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-bold">
        Meus projetos
      </h1>

      <p className="text-neutral-400">
        Olá, {usuario?.nome}. Acompanhe seus pedidos de orçamento.
      </p>

      <Link
        className="inline-block rounded bg-orange-500 px-4 py-3 font-semibold text-neutral-950"
        to="/cliente/pedir-orcamento"
      >
        Pedir orçamento
      </Link>

      {erro && (
        <p role="alert" className="text-red-400">
          {erro}
        </p>
      )}

      {sucesso && (
        <p role="status" className="text-green-400">
          {sucesso}
        </p>
      )}

      {carregando && (
        <p className="text-neutral-400">
          Carregando pedidos...
        </p>
      )}

      {!carregando && pedidos.length === 0 && (
        <p className="text-neutral-400">
          Você ainda não possui pedidos.
        </p>
      )}

      {pedidos.map(p => {
        
        const podeDecidir =
        p.status === 'DESENHO_EM_APROVACAO' &&
        p.valorTotal != null &&
        p.valorAprovado == null &&
        p.desenhoAprovado == null &&
        Boolean(p.desenhoFinalUrl)


        const decisao = decisoes[p.id] || {}
        const sessoesProjeto = sessoes
          .filter(s => Number(s.idProjeto) === Number(p.id))
          .sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio))
        const retoquePendente = sessoesProjeto.find(
          s => s.retoque && s.status === 'AGENDADA'
        )
        const retoquesRealizados = sessoesProjeto.filter(
          s => s.retoque && s.status === 'REALIZADA'
        ).length
        const sessoesNormais = sessoesProjeto.filter(
        s => !s.retoque && s.status !== 'CANCELADA'
        )

        const sessoesRealizadas = sessoesNormais.filter(
        s => s.status === 'REALIZADA'
        ).length

      const totalSessoes = Number(p.sessoesEstimadas ?? 0)

      const todasRealizadas =
      totalSessoes > 0 &&
      sessoesRealizadas >= totalSessoes

        const podeAgendar =
        !carregandoSessoes &&
        !erroSessoes &&
        ['APROVADO', 'APTO_A_AGENDAR'].includes(p.status) &&
        p.valorAprovado === true &&
        p.desenhoAprovado === true &&
        sessoesNormais.length < totalSessoes &&
        !sessoesProjeto.some(s => s.status === 'AGENDADA')

        return (
          <article
            key={p.id}
            className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900 p-5"
          >
            <div>
              <h2 className="text-lg font-bold">
                Pedido #{p.id} — {p.tatuadorNome}
              </h2>

              <p className="mt-2">{p.descricao}</p>

              <p className="mt-2 text-sm text-orange-400">
          {({
            ORCAMENTO_SOLICITADO: 'ORÇAMENTO SOLICITADO',
            DESENHO_EM_APROVACAO: 'DESENHO EM APROVAÇÃO',
            APROVADO: 'APROVADO',
            SESSAO_AGENDADA: 'SESSÃO AGENDADA',
            EM_CICATRIZACAO: 'EM CICATRIZAÇÃO',
            APTO_A_AGENDAR: 'APTO A AGENDAR',
            EM_GARANTIA: 'EM GARANTIA',
            CONCLUIDO: 'CONCLUÍDO',
            RECUSADO: 'RECUSADO'
            }[p.status] || p.status.replaceAll('_', ' '))}
              </p>
            </div>

            {p.valorTotal != null && (
              <div className="rounded bg-neutral-800 p-4">
                <h3 className="mb-2 font-semibold">
                  Orçamento do tatuador
                </h3>

                <p className="text-xl font-bold text-orange-400">
                  {Number(p.valorTotal).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                  })}
                </p>

                <p className="text-sm text-neutral-300">
                  {p.sessoesEstimadas} sessões estimadas
                </p>

                <p className="text-sm text-neutral-300">
                  {p.duracaoSessaoMinutos ?? 'Não informada'} minutos por sessão
                </p>
              </div>
            )}

            {p.imagemReferenciaUrl && (
              <div>
                <h3 className="mb-2 font-semibold">
                  Imagem de referência
                </h3>

                <LinkImagem url={p.imagemReferenciaUrl}>
                  Visualizar referência
                </LinkImagem>
              </div>
            )} 
            
            {p.desenhoFinalUrl && (
              <div className="mt-4 rounded-lg border border-orange-500/30 bg-neutral-900 p-4">
                <h3 className="mb-2 font-semibold text-orange-400">
                  Desenho final apresentado
                </h3>

                <p className="mb-3 text-sm text-neutral-400"

                ></p>

                <LinkImagem url={p.desenhoFinalUrl}>
                  Visualizar desenho final
                </LinkImagem>
              </div>
            )}

            {p.valorTotal != null && (
              <div className="space-y-2 rounded border border-neutral-700 p-4">
                <h3 className="font-semibold">
                  Situação das aprovações
                </h3>

                <p>
                  Valor: <strong>{situacao(p.valorAprovado)}</strong>
                </p>

                <p>
                  Desenho: <strong>{situacao(p.desenhoAprovado)}</strong>
                </p>

                {p.dataDecisaoValor && (
                  <p className="text-sm text-neutral-400">
                    Decisão do valor: {formatarData(p.dataDecisaoValor)}
                  </p>
                )}

                {p.dataDecisaoDesenho && (
                  <p className="text-sm text-neutral-400">
                    Decisão do desenho: {formatarData(p.dataDecisaoDesenho)}
                  </p>
                )}
              </div>
            )}

            {podeDecidir && (
              <div className="space-y-4 rounded border border-orange-500/40 p-4">
                <h3 className="text-lg font-bold">
                  Aprovar ou recusar
                </h3>

                <p className="text-sm text-neutral-400">
                  Avalie o orçamento e o desenho apresentado
                  pelo tatuador antes de confirmar.
                </p>

                <fieldset className="space-y-2">
                  <legend className="font-semibold">
                    1. Você aprova o valor?
                  </legend>

                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`valor-${p.id}`}
                      checked={decisao.valor === true}
                      onChange={() =>
                        alterarDecisao(p.id, 'valor', true)
                      }
                    />
                    Aprovar valor
                  </label>

                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`valor-${p.id}`}
                      checked={decisao.valor === false}
                      onChange={() =>
                        alterarDecisao(p.id, 'valor', false)
                      }
                    />
                    Recusar valor
                  </label>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="font-semibold">
                    2. Você aprova o desenho?
                  </legend>

                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`desenho-${p.id}`}
                      checked={decisao.desenho === true}
                      onChange={() =>
                        alterarDecisao(p.id, 'desenho', true)
                      }
                    />
                    Aprovar desenho
                  </label>

                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`desenho-${p.id}`}
                      checked={decisao.desenho === false}
                      onChange={() =>
                        alterarDecisao(p.id, 'desenho', false)
                      }
                    />
                    Recusar desenho
                  </label>
                </fieldset>

                <button
                  type="button"
                  disabled={salvandoId === p.id}
                  onClick={() => enviarDecisao(p)}
                  className="rounded bg-orange-500 px-4 py-3 font-semibold text-neutral-950 disabled:opacity-50"
                >
                  {salvandoId === p.id
                    ? 'Salvando...'
                    : 'Confirmar decisões'}
                </button>
              </div>
            )}

                      {['APROVADO', 'APTO_A_AGENDAR'].includes(p.status) && (
            <div className="space-y-3 rounded-lg border border-green-500/30 bg-green-500/10 p-4">

              <p className="font-semibold text-green-400">
                {p.status === 'APTO_A_AGENDAR'
                  ? 'Próxima sessão liberada!'
                  : 'Orçamento e desenho aprovados!'}
              </p>

              {podeAgendar && (
                <>
                  <p className="text-sm text-neutral-300">
                    Escolha uma data e um horário para sua sessão.
                  </p>

                  <Link
                    to={`/cliente/projetos/${p.id}/agendar`}
                    className="inline-block rounded-lg bg-orange-500 px-4 py-3 font-semibold text-neutral-950 hover:bg-orange-400"
                  >
                    {sessoesRealizadas > 0
                      ? 'Agendar próxima sessão'
                      : 'Agendar sessão'}
                  </Link>
                </>
              )}
            </div>
          )}

              {p.status === 'EM_CICATRIZACAO' && (
                <div className="space-y-4 rounded-lg border border-orange-500/30 bg-orange-500/5 p-4">

                  <h3 className="font-semibold text-orange-400">
                    {todasRealizadas
                      ? 'Aguardando conclusão do projeto'
                      : 'Período de cicatrização'}
                  </h3>

    {!carregandoSessoes && !erroSessoes && (
      <div className="space-y-2">

        <div className="flex justify-between text-sm">
          <span className="text-neutral-400">
            Sessões realizadas
          </span>

          <span className="font-semibold">
            {sessoesRealizadas} de {totalSessoes}
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-neutral-700">
          <div
            className="h-full rounded-full bg-orange-500"
            style={{
              width: `${totalSessoes > 0
                ? Math.min(100, sessoesRealizadas / totalSessoes * 100)
                        : 0}%`
                    }}
                  />
                </div>

              </div>
            )}

              {todasRealizadas ? (
                <p className="text-sm text-neutral-300">
                  Todas as sessões previstas foram realizadas.
                  Aguarde a conclusão do projeto pelo tatuador.
                </p>
              ) : (
                <>
                  {p.dataLibProxima && (
                    <div className="rounded-lg bg-neutral-800 p-3">
                      <p className="text-sm text-neutral-400">
                        Próxima sessão liberada a partir de
                      </p>

                      <p className="mt-1 text-xl font-bold text-orange-400">
                        {new Date(
                          `${p.dataLibProxima}T12:00:00`
                        ).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  )}

                  <p className="text-sm text-neutral-300">
                    Aguarde o término do período de cicatrização
                    para agendar sua próxima sessão.
                  </p>

                  <button
                    type="button"
                    disabled
                    className="cursor-not-allowed rounded-lg bg-neutral-800 px-4 py-3 font-semibold text-neutral-500"
                  >
                    Agendar próxima sessão
                  </button>
                </>
              )}

            </div>
          )}

            {['EM_GARANTIA', 'CONCLUIDO'].includes(p.status) && (
  <div className="space-y-4 rounded-lg border border-purple-500/30 bg-purple-500/5 p-4">

    <h3 className="font-semibold text-purple-400">
      Garantia da tatuagem
    </h3>

    {p.dataInicioGarantia && p.dataLimiteGarantia ? (() => {

      const inicio = new Date(
        `${p.dataInicioGarantia}T00:00:00Z`
      )

      const limite = new Date(
        `${p.dataLimiteGarantia}T00:00:00Z`
      )

      const dataHoje = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'America/Recife'
      }).format(new Date())

      const hoje = new Date(`${dataHoje}T00:00:00Z`)

      const prazoTotal = Math.max(
        1,
        Math.round((limite - inicio) / 86400000)
      )

      const diasRestantes = Math.max(
        0,
        Math.round((limite - hoje) / 86400000)
      )

      const garantiaAtiva =
        p.status === 'EM_GARANTIA' && hoje >= inicio && hoje <= limite

      const percentual = garantiaAtiva
        ? Math.min(100, diasRestantes / prazoTotal * 100)
        : 0

      return (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">

            <p className="text-sm text-neutral-300">
              Todas as sessões previstas foram realizadas.
            </p>

            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
              garantiaAtiva
                ? 'bg-purple-500/15 text-purple-400'
                : 'bg-neutral-700 text-neutral-300'
            }`}>
              {garantiaAtiva
                ? 'Garantia ativa'
                : 'Garantia encerrada'}
            </span>

          </div>

          <div className="grid gap-3 sm:grid-cols-2">

            <div className="rounded-lg bg-neutral-800 p-3">
              <p className="text-sm text-neutral-400">
                Início da garantia
              </p>

              <p className="mt-1 font-semibold">
                {p.dataInicioGarantia.split('-').reverse().join('/')}
              </p>
            </div>

            <div className="rounded-lg bg-neutral-800 p-3">
              <p className="text-sm text-neutral-400">
                Término da garantia
              </p>

              <p className="mt-1 font-semibold text-purple-400">
                {p.dataLimiteGarantia.split('-').reverse().join('/')}
              </p>
            </div>

          </div>

          <div className="space-y-2">

            <div className="flex justify-between text-sm">

              <span className="text-neutral-400">
                Prazo restante
              </span>

              <span className="font-semibold text-purple-400">
                {garantiaAtiva
                  ? `${diasRestantes} dias`
                  : 'Encerrado'}
              </span>

            </div>

            <div className="h-2 overflow-hidden rounded-full bg-neutral-700">

              <div
                className="h-full rounded-full bg-purple-500"
                style={{ width: `${percentual}%` }}
              />

            </div>

          </div>

          {garantiaAtiva ? (
            <p className="text-sm text-neutral-300">
              Durante o período de garantia, você tem direito
              ao retoque conforme as regras do estúdio.
            </p>
          ) : (
            <p className="text-sm text-neutral-400">
              O período de garantia deste projeto foi encerrado.
              Um novo retoque exige um novo orçamento.
            </p>
          )}

          {!carregandoSessoes && !erroSessoes && (
            <div className="space-y-3 border-t border-purple-500/20 pt-3">
              <p className="text-sm text-neutral-300">
                Sessões normais: {sessoesRealizadas} de {totalSessoes}
                {' · '}Retoques realizados: {retoquesRealizados}
              </p>
              {retoquePendente ? (
                <p className="rounded-lg bg-neutral-800 p-3 text-sm text-purple-400">
                  Retoque já agendado para {formatarData(retoquePendente.dataHoraInicio)}.
                </p>
              ) : garantiaAtiva ? (
                <Link
                  to={`/cliente/projetos/${p.id}/agendar?retoque=true`}
                  className="inline-block rounded-lg bg-orange-500 px-4 py-3 font-semibold text-neutral-950 hover:bg-orange-400"
                >
                  Solicitar retoque gratuito
                </Link>
              ) : p.status === 'CONCLUIDO' ? (
                <Link
                  to={`/cliente/pedir-orcamento?origem=${p.id}`}
                  className="inline-block rounded-lg bg-orange-500 px-4 py-3 font-semibold text-neutral-950 hover:bg-orange-400"
                >
                  Solicitar novo orçamento
                </Link>
              ) : null}
            </div>
          )}
          {carregandoSessoes && <p className="text-sm text-neutral-400">Consultando retoques...</p>}
          {erroSessoes && <p role="alert" className="text-sm text-red-400">Não foi possível consultar os retoques.</p>}

        </>
      )

    })() : (
      <p className="text-sm text-neutral-400">
        Informações da garantia indisponíveis.
      </p>
    )}

    </div>
  )}

            {(p.status === 'APROVADO' || p.status === 'SESSAO_AGENDADA' || sessoesProjeto.length > 0) && (
              <div className="space-y-3 rounded-lg border border-neutral-700 p-4">
                <h3 className="font-semibold">Sessões do projeto</h3>
                {carregandoSessoes && <p className="text-sm text-neutral-400">Carregando sessões...</p>}
                {erroSessoes && <p role="alert" className="text-sm text-red-400">{erroSessoes}</p>}
                {!carregandoSessoes && !erroSessoes && sessoesProjeto.length === 0 && (
                  <p className="text-sm text-neutral-400">Nenhuma sessão registrada.</p>
                )}
                {sessoesProjeto.map(sessao => (
                  <div key={sessao.idSessao} className="space-y-3 rounded-lg border border-neutral-700 bg-neutral-800/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold">{sessao.retoque ? 'Sessão de retoque gratuito' : 'Sessão de tatuagem'}</h4>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        sessao.status === 'AGENDADA' ? 'bg-green-500/10 text-green-400' :
                        sessao.status === 'CANCELADA' ? 'bg-red-500/10 text-red-400' : 'bg-neutral-700 text-neutral-300'
                      }`}>{sessao.status.replaceAll('_', ' ')}</span>
                    </div>
                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                      <div><p className="text-neutral-400">Data</p><p className="font-medium">{new Date(sessao.dataHoraInicio).toLocaleDateString('pt-BR')}</p></div>
                      <div><p className="text-neutral-400">Horário</p><p className="font-medium">{sessao.dataHoraInicio.slice(11, 16)} – {sessao.dataHoraFim.slice(11, 16)}</p></div>
                      <div><p className="text-neutral-400">Tatuador</p><p className="font-medium">{sessao.nomeTatuador}</p></div>
                      <div><p className="text-neutral-400">Sala</p><p className="font-medium">{sessao.nomeSala}</p></div>
                    </div>
                    {sessao.observacoes && (
                      <div className="border-t border-neutral-700 pt-3">
                        <p className="text-sm text-neutral-400">Observações</p>
                        <p className="mt-1 text-sm">{sessao.observacoes}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {p.status === 'RECUSADO' && (
              <p className="font-semibold text-red-400">
                O orçamento ou o desenho foi recusado.
              </p>
            )}
          </article>
        )
      })}
    </section>
  )
}
