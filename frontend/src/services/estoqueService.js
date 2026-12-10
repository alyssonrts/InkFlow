import api from './api.js'

export async function listarMateriais() {
  const resposta = await api.get('/materiais')
  return resposta.data.data
}

export async function cadastrarMaterial(dados) {
  const resposta = await api.post('/materiais', dados)
  return resposta.data.data
}

export async function listarLotes(materialId) {
  const resposta = await api.get('/lotes', {
    params: materialId ? { materialId } : {},
  })

  return resposta.data.data
}

export async function cadastrarLote(dados) {
  const resposta = await api.post('/lotes', dados)
  return resposta.data.data
}