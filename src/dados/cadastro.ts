// Cadastro de quem testa: projeto "sismobilidade" no Supabase (passo a passo no README).
// A URL e a chave publicável podem ficar no código: quem protege os dados é o banco (supabase/cadastro.sql).
// Nunca coloque aqui a chave secreta (sb_secret_ ou service_role) nem a senha do banco.
// Para abrir o app sem cadastro, deixe os dois vazios.
export const BANCO: { url: string; chave: string } = {
  url: import.meta.env.VITE_SUPABASE_URL ?? 'https://bfdohpsculgnaztntcfs.supabase.co',
  chave: import.meta.env.VITE_SUPABASE_CHAVE ?? 'sb_publishable_aLVovllxnyzcSOBG6C067A_4KrS9iWg',
}
