import { useEffect, useState } from 'react'

import {
  listarMateriais,
  cadastrarMaterial,
  listarLotes,
  cadastrarLote,
} from '../services/estoqueService.js'

import { mensagemDeErro } from '../services/api.js'

import {
  estiloCampo,
  botaoPrimario,
  botaoSecundario,
} from '../components/estilos.js'

const materialInicial = {
  nome: '',
  unidade: 'un',
  estoqueMinimo: '',
}

const loteInicial = {
  materialId: '',
  codigoLote: '',
  quantidade: '',
  dataValidade: '',
}

function formatarData(data) {
  return data ? data.split('-').reverse().join('/') : '-'
}

export default function MateriaisLotes() {
  const [materiais, setMateriais] = useState([])
  const [lotes, setLotes] = useState([])

  const [material, setMaterial] = useState(materialInicial)
  const [lote, setLote] = useState(loteInicial)

  const [filtro, setFiltro] = useState('')
  const [formulario, setFormulario] = useState('')

  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function carregar() {
    setCarregando(true)
    setErro('')

    try {
      const [listaMateriais, listaLotes] = await Promise.all([
        listarMateriais(),
        listarLotes(),
      ])

      setMateriais(listaMateriais)
      setLotes(listaLotes)
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  function abrirFormulario(tipo) {
    setErro('')
    setSucesso('')
    setFormulario(tipo)
  }

  async function salvarMaterial(evento) {
    evento.preventDefault()

    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      await cadastrarMaterial({
        nome: material.nome.trim(),
        unidade: material.unidade.trim(),
        estoqueMinimo: Number(material.estoqueMinimo),
      })

      setMaterial(materialInicial)
      setFormulario('')
      setSucesso('Material cadastrado com sucesso!')

      await carregar()
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setSalvando(false)
    }
  }

  async function salvarLote(evento) {
    evento.preventDefault()

    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      await cadastrarLote({
        materialId: Number(lote.materialId),
        codigoLote: lote.codigoLote.trim(),
        quantidade: Number(lote.quantidade),
        dataValidade: lote.dataValidade,
      })

      setLote(loteInicial)
      setFormulario('')
      setSucesso('Lote cadastrado com sucesso!')

      await carregar()
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setSalvando(false)
    }
  }

  const criticos = materiais.filter(m => m.estoqueBaixo)

  const lotesDisponiveis = lotes.filter(l => l.disponivel)

  const lotesVencidos = lotes.filter(l => l.vencido)

  const lotesFiltrados = filtro
    ? lotes.filter(l => String(l.materialId) === filtro)
    : lotes

  return (
    <div className="space-y-6">

      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            Materiais e lotes
          </h1>

          <p className="mt-1 text-sm text-neutral-400">
            Gerencie os materiais, lotes e níveis de estoque.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={botaoSecundario}
            disabled={salvando || carregando}
            onClick={() => abrirFormulario('material')}
          >
            + Novo material
          </button>

          <button
            type="button"
            className={botaoPrimario}
            disabled={
              salvando ||
              carregando ||
              materiais.length === 0
            }
            onClick={() => abrirFormulario('lote')}
          >
            + Novo lote
          </button>
        </div>
      </div>

      {/* Mensagens */}
      {erro && (
        <div
          role="alert"
          className="rounded-md border border-red-800 bg-red-950/40 p-3 text-red-300"
        >
          {erro}
        </div>
      )}

      {sucesso && (
        <div
          role="status"
          className="rounded-md border border-green-800 bg-green-950/40 p-3 text-green-300"
        >
          {sucesso}
        </div>
      )}

      {/* Indicadores */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {[
          ['Materiais cadastrados', materiais.length],
          ['Lotes disponíveis', lotesDisponiveis.length],
          ['Estoque crítico', criticos.length],
          ['Lotes vencidos', lotesVencidos.length],
        ].map(([titulo, valor], indice) => (
          <div
            key={titulo}
            className="rounded-lg border border-neutral-800 bg-neutral-900 p-4"
          >
            <p className="text-sm text-neutral-400">
              {titulo}
            </p>

            <p className={`mt-2 text-3xl font-bold ${
              indice >= 2 && valor > 0
                ? 'text-red-400'
                : 'text-neutral-100'
            }`}>
              {carregando ? '...' : valor}
            </p>
          </div>
        ))}

      </div>

      {/* Formulário de material */}
      {formulario === 'material' && (
        <section className="rounded-lg border border-neutral-700 bg-neutral-900 p-5">

          <h2 className="mb-4 text-lg font-bold">
            Cadastrar material
          </h2>

          <form onSubmit={salvarMaterial} className="space-y-4">

            <div className="grid gap-4 md:grid-cols-3">

              <label className="text-sm">
                Nome do material *

                <input
                  className={estiloCampo}
                  required
                  maxLength={100}
                  value={material.nome}
                  onChange={e => setMaterial({
                    ...material,
                    nome: e.target.value,
                  })}
                />
              </label>

              <label className="text-sm">
                Unidade *

                <select
                  className={estiloCampo}
                  value={material.unidade}
                  onChange={e => setMaterial({
                    ...material,
                    unidade: e.target.value,
                  })}
                >
                  <option value="un">Unidade</option>
                  <option value="ml">Mililitro</option>
                  <option value="par">Par</option>
                  <option value="g">Grama</option>
                  <option value="cx">Caixa</option>
                </select>
              </label>

              <label className="text-sm">
                Estoque mínimo *

                <input
                  className={estiloCampo}
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={material.estoqueMinimo}
                  onChange={e => setMaterial({
                    ...material,
                    estoqueMinimo: e.target.value,
                  })}
                />
              </label>

            </div>

            <div className="flex justify-end gap-2">

              <button
                type="button"
                className={botaoSecundario}
                disabled={salvando}
                onClick={() => setFormulario('')}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className={botaoPrimario}
                disabled={salvando}
              >
                {salvando ? 'Salvando...' : 'Salvar material'}
              </button>

            </div>

          </form>
        </section>
      )}

      {/* Formulário de lote */}
      {formulario === 'lote' && (
        <section className="rounded-lg border border-neutral-700 bg-neutral-900 p-5">

          <h2 className="mb-4 text-lg font-bold">
            Cadastrar lote
          </h2>

          <form onSubmit={salvarLote} className="space-y-4">

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

              <label className="text-sm">
                Material *

                <select
                  className={estiloCampo}
                  required
                  value={lote.materialId}
                  onChange={e => setLote({
                    ...lote,
                    materialId: e.target.value,
                  })}
                >
                  <option value="">Selecione</option>

                  {materiais.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.nome} ({m.unidade})
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm">
                Código do lote *

                <input
                  className={estiloCampo}
                  required
                  maxLength={50}
                  value={lote.codigoLote}
                  onChange={e => setLote({
                    ...lote,
                    codigoLote: e.target.value,
                  })}
                />
              </label>

              <label className="text-sm">
                Quantidade *

                <input
                  className={estiloCampo}
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={lote.quantidade}
                  onChange={e => setLote({
                    ...lote,
                    quantidade: e.target.value,
                  })}
                />
              </label>

              <label className="text-sm">
                Data de validade *

                <input
                  className={estiloCampo}
                  type="date"
                  required
                  value={lote.dataValidade}
                  onChange={e => setLote({
                    ...lote,
                    dataValidade: e.target.value,
                  })}
                />
              </label>

            </div>

            <div className="flex justify-end gap-2">

              <button
                type="button"
                className={botaoSecundario}
                disabled={salvando}
                onClick={() => setFormulario('')}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className={botaoPrimario}
                disabled={salvando}
              >
                {salvando ? 'Salvando...' : 'Salvar lote'}
              </button>

            </div>

          </form>
        </section>
      )}

      {/* Estoque crítico */}
      {!carregando && criticos.length > 0 && (
        <section className="rounded-lg border border-orange-800 bg-orange-950/20 p-4">

          <h2 className="font-bold text-orange-400">
            Atenção: estoque crítico
          </h2>

          <div className="mt-2 space-y-1 text-sm text-neutral-300">
            {criticos.map(m => (
              <p key={m.id}>
                {m.nome}: {m.estoqueDisponivel} {m.unidade}
                {' — mínimo: '}
                {m.estoqueMinimo} {m.unidade}
              </p>
            ))}
          </div>

        </section>
      )}

      {/* Tabela de materiais */}
      <section className="rounded-lg border border-neutral-800 bg-neutral-900">

        <div className="flex items-center justify-between border-b border-neutral-800 p-4">

          <h2 className="text-lg font-bold">
            Materiais cadastrados
          </h2>

          <button
            type="button"
            className="text-sm text-orange-400 hover:underline"
            disabled={carregando || salvando}
            onClick={carregar}
          >
            Atualizar
          </button>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-neutral-950/50 text-neutral-400">
              <tr>
                <th className="p-3">Material</th>
                <th className="p-3">Unidade</th>
                <th className="p-3">Estoque total</th>
                <th className="p-3">Disponível</th>
                <th className="p-3">Estoque mínimo</th>
                <th className="p-3">Situação</th>
                <th className="p-3">Ação</th>
              </tr>
            </thead>

            <tbody>

              {carregando ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-neutral-400">
                    Carregando materiais...
                  </td>
                </tr>
              ) : materiais.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-neutral-400">
                    Nenhum material cadastrado.
                  </td>
                </tr>
              ) : materiais.map(m => (
                <tr
                  key={m.id}
                  className="border-t border-neutral-800 hover:bg-neutral-800/40"
                >

                  <td className="p-3 font-medium">{m.nome}</td>
                  <td className="p-3">{m.unidade}</td>
                  <td className="p-3">{m.estoqueTotal}</td>
                  <td className="p-3">{m.estoqueDisponivel}</td>
                  <td className="p-3">{m.estoqueMinimo}</td>

                  <td className="p-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      m.estoqueBaixo
                        ? 'bg-red-950 text-red-300'
                        : 'bg-green-950 text-green-300'
                    }`}>
                      {m.estoqueBaixo ? 'Estoque baixo' : 'Normal'}
                    </span>
                  </td>

                  <td className="p-3">
                    <button
                      type="button"
                      className="text-orange-400 hover:underline"
                      onClick={() => setFiltro(String(m.id))}
                    >
                      Ver lotes
                    </button>
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>
      </section>

      {/* Tabela de lotes */}
      <section className="rounded-lg border border-neutral-800 bg-neutral-900">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 p-4">

          <h2 className="text-lg font-bold">
            Lotes cadastrados
          </h2>

          <select
            aria-label="Filtrar lotes por material"
            className="rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm"
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          >
            <option value="">Todos os materiais</option>

            {materiais.map(m => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-neutral-950/50 text-neutral-400">
              <tr>
                <th className="p-3">Material</th>
                <th className="p-3">Código do lote</th>
                <th className="p-3">Quantidade</th>
                <th className="p-3">Validade</th>
                <th className="p-3">Situação</th>
              </tr>
            </thead>

            <tbody>

              {carregando ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-neutral-400">
                    Carregando lotes...
                  </td>
                </tr>
              ) : lotesFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-neutral-400">
                    Nenhum lote encontrado.
                  </td>
                </tr>
              ) : lotesFiltrados.map(l => (
                <tr
                  key={l.id}
                  className="border-t border-neutral-800 hover:bg-neutral-800/40"
                >

                  <td className="p-3">{l.materialNome}</td>
                  <td className="p-3">{l.codigoLote}</td>

                  <td className="p-3">
                    {l.quantidade} {l.unidade}
                  </td>

                  <td className="p-3">
                    {formatarData(l.dataValidade)}
                  </td>

                  <td className="p-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      l.vencido
                        ? 'bg-red-950 text-red-300'
                        : l.disponivel
                          ? 'bg-green-950 text-green-300'
                          : 'bg-neutral-800 text-neutral-400'
                    }`}>
                      {l.vencido
                        ? 'Vencido'
                        : l.disponivel
                          ? 'Disponível'
                          : 'Esgotado'}
                    </span>
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>
      </section>

    </div>
  )
}