import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import {
  listarSessoes,
  encerrarSessao,
} from '../services/agendamentoService.js'

import {
  listarMateriais,
  listarLotes,
} from '../services/estoqueService.js'

import { listarPedidos } from '../services/orcamentoService.js'
import { enviarImagem } from '../services/imagemService.js'
import { mensagemDeErro } from '../services/api.js'

const campo =
  'w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-orange-500'

const botaoPrimario =
  'rounded-md bg-orange-500 px-5 py-3 text-sm font-bold text-neutral-950 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50'

const botaoSecundario =
  'rounded-md border border-neutral-700 px-4 py-2.5 text-sm text-neutral-300 transition hover:border-orange-500 hover:text-orange-400'

function formatarData(data) {
  if (!data) return '—'

  const partes = data.slice(0, 10).split('-')

  return `${partes[2]}/${partes[1]}/${partes[0]}`
}

function formatarHorario(dataHora) {
  return dataHora?.slice(11, 16) || '--:--'
}

function agoraRecife() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Recife',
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
}

function novoMaterial() {
  return {
    materialId: '',
    loteId: '',
    quantidade: 1,
  }
}

export default function RegistrarSessao() {
  const { sessaoId } = useParams()
  const navigate = useNavigate()

  const [sessao, setSessao] = useState(null)
  const [projeto, setProjeto] = useState(null)
  const [numeroSessao, setNumeroSessao] = useState(1)

  const [materiais, setMateriais] = useState([])
  const [lotes, setLotes] = useState([])

  const [areaTrabalhada, setAreaTrabalhada] = useState('')
  const [duracaoRealMinutos, setDuracaoRealMinutos] = useState('')
  const [observacoes, setObservacoes] = useState('')

  const [itens, setItens] = useState([novoMaterial()])
  const [fotos, setFotos] = useState([])
  const [previews, setPreviews] = useState([])

  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    let ativo = true

    async function carregar() {
      setCarregando(true)
      setErro('')

      try {
        const [
          sessoesRecebidas,
          materiaisRecebidos,
          lotesRecebidos,
          projetosRecebidos,
        ] = await Promise.all([
          listarSessoes(),
          listarMateriais(),
          listarLotes(),
          listarPedidos(),
        ])

        if (!ativo) return

        const encontrada = sessoesRecebidas.find(
          (item) => Number(item.idSessao) === Number(sessaoId)
        )

        if (!encontrada) {
          throw new Error('Sessão não encontrada.')
        }

        if (encontrada.status !== 'AGENDADA') {
          throw new Error(
            'Somente sessões agendadas podem ser encerradas.'
          )
        }


        if (encontrada.dataHoraInicio > agoraRecife()) {
          throw new Error(
            'Não é possível encerrar uma sessão antes do horário agendado.'
          )
        }

        const projetoEncontrado = projetosRecebidos.find(
          (item) => Number(item.id) === Number(encontrada.idProjeto)
        )

        const sessoesProjeto = sessoesRecebidas
          .filter(
            (item) =>
              item.idProjeto === encontrada.idProjeto &&
              item.status !== 'CANCELADA' &&
              !item.retoque
          )
          .sort((a, b) =>
            a.dataHoraInicio.localeCompare(b.dataHoraInicio)
          )

        const posicao = sessoesProjeto.findIndex(
          (item) => item.idSessao === encontrada.idSessao
        )

        setSessao(encontrada)
        setProjeto(projetoEncontrado || null)
        setNumeroSessao(posicao + 1)

        setMateriais(materiaisRecebidos || [])
        setLotes(lotesRecebidos || [])

        setAreaTrabalhada(
          projetoEncontrado?.regiaoCorpo || ''
        )

        setDuracaoRealMinutos(
          encontrada.retoque ? 60 : (projetoEncontrado?.duracaoSessaoMinutos || '')
        )
      } catch (e) {
        if (ativo) {
          setErro(
            (e.response || e.isAxiosError ? mensagemDeErro(e) : e.message) ||
              'Não foi possível carregar a sessão.'
          )
        }
      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    carregar()

    return () => {
      ativo = false
    }
  }, [sessaoId])

  useEffect(() => {
    const urls = fotos.map((foto) =>
      URL.createObjectURL(foto.arquivo)
    )

    setPreviews(urls)

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [fotos])

  function lotesDisponiveis(materialId) {
    return lotes.filter(
      (lote) =>
        Number(lote.materialId) === Number(materialId) &&
        lote.disponivel &&
        !lote.vencido &&
        lote.quantidade > 0
    )
  }

  function atualizarItem(indice, propriedade, valor) {
    setItens((anteriores) =>
      anteriores.map((item, i) => {
        if (i !== indice) return item

        if (propriedade === 'materialId') {
          return {
            ...item,
            materialId: valor,
            loteId: '',
            quantidade: 1,
          }
        }

        if (propriedade === 'loteId') {
          return {
            ...item,
            loteId: valor,
            quantidade: 1,
          }
        }

        return {
          ...item,
          [propriedade]: valor,
        }
      })
    )
  }

  function adicionarMaterial() {
    if (itens.length >= 100) return

    setItens((anteriores) => [
      ...anteriores,
      novoMaterial(),
    ])
  }

  function removerMaterial(indice) {
    setItens((anteriores) =>
      anteriores.filter((_, i) => i !== indice)
    )
  }

  function selecionarFotos(evento) {
    setErro('')

    const arquivos = Array.from(
      evento.target.files || []
    )

    if (fotos.length + arquivos.length > 10) {
      setErro('É permitido adicionar até 10 fotos.')
      evento.target.value = ''
      return
    }

    for (const arquivo of arquivos) {
      if (
        !['image/jpeg', 'image/png'].includes(arquivo.type)
      ) {
        setErro('Selecione apenas imagens JPG ou PNG.')
        evento.target.value = ''
        return
      }

      if (arquivo.size > 10 * 1024 * 1024) {
        setErro('Cada imagem deve possuir até 10 MB.')
        evento.target.value = ''
        return
      }
    }

    setFotos((anteriores) => [
      ...anteriores,
      ...arquivos.map((arquivo) => ({
        arquivo,
        url: null,
      })),
    ])

    evento.target.value = ''
  }

  function removerFoto(indice) {
    setFotos((anteriores) =>
      anteriores.filter((_, i) => i !== indice)
    )
  }

  async function confirmarEncerramento(evento) {
    evento.preventDefault()

    if (enviando || resultado) return

    setErro('')

    if (!areaTrabalhada.trim()) {
      setErro('Informe a área trabalhada.')
      return
    }

    const duracao = Number(duracaoRealMinutos)

    if (!Number.isInteger(duracao) || duracao <= 0) {
      setErro('Informe uma duração válida em minutos.')
      return
    }

    if (itens.length === 0) {
      setErro('Adicione pelo menos um material utilizado.')
      return
    }

    const consumoPorLote = new Map()

    for (const item of itens) {
      const quantidade = Number(item.quantidade)

      if (
        !item.materialId ||
        !item.loteId ||
        !Number.isInteger(quantidade) ||
        quantidade <= 0
      ) {
        setErro(
          'Preencha o material, o lote e a quantidade de todos os itens.'
        )
        return
      }

      const lote = lotesDisponiveis(
        item.materialId
      ).find(
        (registro) =>
          Number(registro.id) === Number(item.loteId)
      )

      if (!lote) {
        setErro('Um dos lotes selecionados está indisponível.')
        return
      }

      const loteId = Number(item.loteId)

      const total =
        (consumoPorLote.get(loteId) || 0) + quantidade

      if (total > lote.quantidade) {
        setErro(
          `Estoque insuficiente para o lote ${lote.codigoLote}.`
        )
        return
      }

      consumoPorLote.set(loteId, total)
    }

    const confirmado = window.confirm(
      'Deseja encerrar esta sessão? O estoque será atualizado automaticamente.'
    )

    if (!confirmado) return

    setEnviando(true)

    try {
      const urlsFotos = []

      for (let i = 0; i < fotos.length; i++) {
        let url = fotos[i].url

        if (!url) {
          const imagem = await enviarImagem(
            fotos[i].arquivo
          )

          url = imagem.url

          if (!url) {
            throw new Error(
              'O servidor não retornou a URL da imagem.'
            )
          }

          setFotos((anteriores) =>
            anteriores.map((foto, indice) =>
              indice === i
                ? { ...foto, url }
                : foto
            )
          )
        }

        urlsFotos.push(url)
      }

      const dados = {
        areaTrabalhada: areaTrabalhada.trim(),
        duracaoRealMinutos: duracao,
        observacoes: observacoes.trim(),
        fotos: urlsFotos,
        materiais: Array.from(
          consumoPorLote,
          ([loteId, quantidade]) => ({
            loteId,
            quantidade,
          })
        ),
      }

      const resposta = await encerrarSessao(
        sessaoId,
        dados
      )

      setResultado(resposta)
    } catch (e) {
      setErro(
        (e.response || e.isAxiosError ? mensagemDeErro(e) : e.message) ||
          'Não foi possível encerrar a sessão.'
      )
    } finally {
      setEnviando(false)
    }
  }

  if (carregando) {
    return (
      <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-6 text-neutral-400">
        Carregando dados da sessão...
      </div>
    )
  }

  if (!sessao) {
    return (
      <div className="space-y-5">
        <h1 className="text-3xl font-bold text-white">
          Registrar sessão
        </h1>

        <div className="rounded-lg border border-red-900 bg-red-950/40 p-5 text-red-300">
          {erro || 'Sessão indisponível.'}
        </div>

        <Link
          to="/tatuador"
          className={botaoSecundario}
        >
          Voltar à agenda
        </Link>
      </div>
    )
  }

  if (resultado) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="rounded-lg border border-green-800 bg-neutral-900 p-8">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-green-950 text-3xl text-green-400">
            ✓
          </div>

          <h1 className="text-2xl font-bold text-green-400">
            {sessao.retoque ? 'Retoque encerrado com sucesso!' : 'Sessão encerrada com sucesso!'}
          </h1>

          <p className="mt-3 text-sm text-neutral-400">
            Os dados da sessão foram registrados e o
            estoque foi atualizado.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-md border border-neutral-700 bg-neutral-950 p-4">
              <p className="text-xs text-neutral-500">
                Status da sessão
              </p>

              <p className="mt-2 font-bold text-green-400">
                Realizada
              </p>
            </div>

            <div className="rounded-md border border-neutral-700 bg-neutral-950 p-4">
              <p className="text-xs text-neutral-500">
                Status do projeto
              </p>

              <p className="mt-2 font-bold text-orange-400">
                {resultado.statusProjeto === 'EM_CICATRIZACAO'
                  ? 'Em cicatrização'
                  : resultado.statusProjeto === 'EM_GARANTIA' ? 'Em garantia' : resultado.statusProjeto === 'CONCLUIDO' ? 'Concluído' : resultado.statusProjeto}
              </p>
            </div>

            <div className="rounded-md border border-neutral-700 bg-neutral-950 p-4">
              <p className="text-xs text-neutral-500">
                Duração real
              </p>

              <p className="mt-2 font-bold text-white">
                {resultado.duracaoRealMinutos} minutos
              </p>
            </div>

            <div className="rounded-md border border-neutral-700 bg-neutral-950 p-4">
              <p className="text-xs text-neutral-500">
                {sessao.retoque ? 'Garantia' : 'Liberação prevista'}
              </p>

              <p className="mt-2 font-bold text-white">
                {sessao.retoque ? 'Prazo original mantido' : formatarData(resultado.dataLibProxima)}
              </p>
            </div>
          </div>

          <h2 className="mb-3 mt-6 font-semibold text-white">
            Materiais registrados
          </h2>

          <div className="divide-y divide-neutral-800">
            {resultado.materiais?.map((material) => (
              <div
                key={material.loteId}
                className="flex justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <p className="text-neutral-200">
                    {material.materialNome}
                  </p>

                  <p className="text-xs text-neutral-500">
                    Lote: {material.codigoLote}
                  </p>
                </div>

                <p className="text-orange-400">
                  {material.quantidade} {material.unidade}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate('/tatuador')}
            className={`${botaoPrimario} mt-6`}
          >
            Voltar à agenda
          </button>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/tatuador"
            className="text-sm text-orange-400 hover:text-orange-300"
          >
            ← Voltar à agenda
          </Link>

          <h1 className="mt-3 text-3xl font-bold text-white">
            {sessao.retoque ? 'Registrar retoque' : 'Registrar sessão'}
          </h1>

          <p className="mt-1 text-sm text-neutral-400">
            Registre a execução e os materiais utilizados.
          </p>
        </div>
      </div>

      {/* Identificação da sessão */}

      <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-5">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <p className="text-xs uppercase text-neutral-500">
              Projeto
            </p>

            <p className="mt-2 font-semibold text-white">
              {sessao.descricaoProjeto}
            </p>

            <p className="mt-1 text-xs text-neutral-500">
              Projeto #{sessao.idProjeto}
            </p>
          </div>

          <div>
            <p className="text-xs uppercase text-neutral-500">
              Cliente
            </p>

            <p className="mt-2 font-semibold text-white">
              {sessao.nomeCliente}
            </p>
          </div>

          <div>
            <p className="text-xs uppercase text-neutral-500">
              Sessão
            </p>

            <p className="mt-2 font-semibold text-orange-400">
              {sessao.retoque ? 'Retoque gratuito' : `${numeroSessao}${projeto?.sessoesEstimadas ? ` de ${projeto.sessoesEstimadas}` : ''}`}
            </p>

            <p className="mt-1 text-xs text-neutral-500">
              Registro #{sessao.idSessao}
            </p>
          </div>

          <div>
            <p className="text-xs uppercase text-neutral-500">
              Data, horário e sala
            </p>

            <p className="mt-2 text-sm font-semibold text-white">
              {formatarData(sessao.dataHoraInicio)}
            </p>

            <p className="mt-1 text-xs text-neutral-400">
              {formatarHorario(sessao.dataHoraInicio)}
              {' – '}
              {formatarHorario(sessao.dataHoraFim)}
            </p>

            <p className="mt-1 text-xs text-neutral-400">
              {sessao.nomeSala}
            </p>
          </div>
        </div>
      </section>

      {erro && (
        <div
          role="alert"
          className="rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-300"
        >
          {erro}
        </div>
      )}

      <form onSubmit={confirmarEncerramento}>
        <fieldset disabled={enviando} className="min-w-0">
          <div className="grid items-start gap-6 xl:grid-cols-2">

            {/* Dados da sessão */}

            <section className="space-y-5 rounded-lg border border-neutral-800 bg-neutral-900 p-5">
              <h2 className="text-lg font-semibold text-white">
                Dados da sessão
              </h2>

              <div>
                <label
                  htmlFor="areaTrabalhada"
                  className="mb-2 block text-sm text-neutral-300"
                >
                  Área trabalhada *
                </label>

                <input
                  id="areaTrabalhada"
                  type="text"
                  value={areaTrabalhada}
                  onChange={(e) =>
                    setAreaTrabalhada(e.target.value)
                  }
                  maxLength={255}
                  required
                  placeholder="Ex.: Antebraço esquerdo"
                  className={campo}
                />
              </div>

              <div>
                <label
                  htmlFor="duracaoReal"
                  className="mb-2 block text-sm text-neutral-300"
                >
                  Duração real (minutos) *
                </label>

                <input
                  id="duracaoReal"
                  type="number"
                  min="1"
                  max="2147483647"
                  step="1"
                  required
                  value={duracaoRealMinutos}
                  onChange={(e) =>
                    setDuracaoRealMinutos(e.target.value)
                  }
                  className={campo}
                />
              </div>

              <div>
                <label
                  htmlFor="observacoes"
                  className="mb-2 block text-sm text-neutral-300"
                >
                  Observações
                </label>

                <textarea
                  id="observacoes"
                  rows={5}
                  maxLength={2000}
                  value={observacoes}
                  onChange={(e) =>
                    setObservacoes(e.target.value)
                  }
                  placeholder="Descreva o procedimento realizado..."
                  className={campo}
                />

                <p className="mt-1 text-right text-xs text-neutral-500">
                  {observacoes.length}/2000
                </p>
              </div>

              {/* Fotografias */}

              <div>
                <h3 className="mb-3 text-sm font-semibold text-neutral-200">
                  Fotos da sessão
                </h3>

                {fotos.length > 0 && (
                  <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {fotos.map((foto, indice) => (
                      <div
                        key={`${foto.arquivo.name}-${indice}`}
                        className="relative overflow-hidden rounded-md border border-neutral-700"
                      >
                        <img
                          src={previews[indice]}
                          alt={`Foto da sessão ${indice + 1}`}
                          className="h-28 w-full object-cover"
                        />

                        <button
                          type="button"
                          aria-label={`Remover foto ${indice + 1}`}
                          onClick={() => removerFoto(indice)}
                          className="absolute right-1 top-1 rounded bg-red-950 px-2 py-1 text-sm text-red-300"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <label className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-neutral-700 bg-neutral-950 p-6 text-center transition hover:border-orange-500">
                  <span className="text-3xl text-orange-400">
                    +
                  </span>

                  <span className="mt-2 text-sm font-semibold text-neutral-300">
                    Adicionar fotos
                  </span>

                  <span className="mt-1 text-xs text-neutral-500">
                    JPG ou PNG, até 10 MB por imagem
                  </span>

                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    multiple
                    disabled={enviando || fotos.length >= 10}
                    onChange={selecionarFotos}
                    className="sr-only"
                  />
                </label>

                <p className="mt-2 text-xs text-neutral-500">
                  {fotos.length} de 10 fotos selecionadas.
                  O envio de fotos é opcional.
                </p>
              </div>
            </section>

            {/* Materiais utilizados */}

            <section className="space-y-5 rounded-lg border border-neutral-800 bg-neutral-900 p-5">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Materiais utilizados
                </h2>

                <p className="mt-1 text-xs text-neutral-400">
                  Informe os materiais e os respectivos lotes.
                </p>
              </div>

              {itens.map((item, indice) => {
                const opcoes = lotesDisponiveis(
                  item.materialId
                )

                const loteSelecionado = opcoes.find(
                  (lote) =>
                    Number(lote.id) === Number(item.loteId)
                )

                return (
                  <div
                    key={indice}
                    className="space-y-4 rounded-lg border border-neutral-700 bg-neutral-950 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-neutral-500">
                        Material {indice + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => removerMaterial(indice)}
                        className="text-xs font-semibold text-red-400 hover:text-red-300"
                      >
                        Remover
                      </button>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-neutral-300">
                        Material *
                      </label>

                      <select
                        aria-label={`Material ${indice + 1}`}
                        required
                        value={item.materialId}
                        onChange={(e) =>
                          atualizarItem(
                            indice,
                            'materialId',
                            e.target.value
                          )
                        }
                        className={campo}
                      >
                        <option value="">
                          Selecione o material
                        </option>

                        {materiais
                          .filter(
                            (material) =>
                              lotesDisponiveis(material.id)
                                .length > 0
                          )
                          .map((material) => (
                            <option
                              key={material.id}
                              value={material.id}
                            >
                              {material.nome} ({material.unidade})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-neutral-300">
                        Lote / validade *
                      </label>

                      <select
                        aria-label={`Lote do material ${indice + 1}`}
                        required
                        disabled={!item.materialId}
                        value={item.loteId}
                        onChange={(e) =>
                          atualizarItem(
                            indice,
                            'loteId',
                            e.target.value
                          )
                        }
                        className={campo}
                      >
                        <option value="">
                          Selecione o lote
                        </option>

                        {opcoes.map((lote) => (
                          <option
                            key={lote.id}
                            value={lote.id}
                          >
                            {lote.codigoLote}
                            {' — '}
                            {formatarData(lote.dataValidade)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-neutral-300">
                        Quantidade *
                      </label>

                      <input
                        aria-label={`Quantidade do material ${indice + 1}`}
                        type="number"
                        min="1"
                        max={loteSelecionado?.quantidade}
                        step="1"
                        required
                        disabled={!item.loteId}
                        value={item.quantidade}
                        onChange={(e) =>
                          atualizarItem(
                            indice,
                            'quantidade',
                            e.target.value
                          )
                        }
                        className={campo}
                      />

                      {loteSelecionado && (
                        <p className="mt-2 text-xs text-green-400">
                          Disponível em estoque:{' '}
                          {loteSelecionado.quantidade}{' '}
                          {loteSelecionado.unidade}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}

              <button
                type="button"
                disabled={itens.length >= 100}
                onClick={adicionarMaterial}
                className="w-full rounded-md border border-dashed border-orange-800 px-4 py-3 text-sm font-semibold text-orange-400 transition hover:bg-orange-950/30 disabled:opacity-50"
              >
                + Adicionar material
              </button>

              <div className="rounded-md border border-orange-900 bg-orange-950/20 p-4">
                <p className="text-sm font-semibold text-orange-300">
                  Atenção
                </p>

                <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                  Ao encerrar a sessão, os materiais serão
                  descontados automaticamente do estoque e
                  vinculados ao registro da sessão.
                </p>

                <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                  {sessao.retoque ? 'O retoque não altera o prazo original da garantia nem a contagem das sessões normais.' : 'O projeto entrará em cicatrização e a data de liberação será calculada conforme o prazo configurado no sistema.'}
                </p>
              </div>
            </section>
          </div>

          {/* Ações */}

          <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-neutral-800 pt-5">
            <button
              type="button"
              onClick={() => navigate('/tatuador')}
              className={botaoSecundario}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={enviando}
              className={botaoPrimario}
            >
              {enviando
                ? 'Encerrando sessão...'
                : sessao.retoque ? 'Encerrar retoque' : 'Encerrar sessão'}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  )
}