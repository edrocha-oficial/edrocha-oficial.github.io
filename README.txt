# Achievement Tracker

Primeira versão de um site responsivo para conferir se jogadores do RetroAchievements conquistaram achievements selecionados.

## Arquivos

- `index.html` — estrutura da página
- `style.css` — layout responsivo (desktop e mobile)
- `app.js` — seleção de jogadores e consulta à API do RetroAchievements
- `ed.jpg` — avatar inicial (adicione seu arquivo)
- `mario.png` — imagem do achievement Bowser Disposer (adicione seu arquivo)

## Publicar no GitHub Pages

1. Crie um repositório público no GitHub.
2. Envie todos os arquivos deste pacote para a raiz do repositório.
3. Coloque `ed.jpg` e `mario.png` na mesma pasta do `index.html`.
4. Vá a Settings > Pages.
5. Em Build and deployment, escolha Deploy from a branch, `main` e `/ (root)`.
6. Salve e aguarde a publicação.

## API Key

Clique em `API` no site e cole sua Web API Key. A chave é guardada apenas em `sessionStorage`, para a sessão atual do navegador. Ela não está escrita nos arquivos do site nem é enviada ao GitHub.

**Importante:** chamadas diretas do navegador à API dependem de o RetroAchievements permitir CORS para a origem do site. Se o navegador bloquear a chamada, será necessário adicionar um pequeno backend/proxy (por exemplo, Cloudflare Worker) e guardar a chave como secret nesse serviço. Não coloque a chave no `app.js`.

## Jogadores

O jogador inicial é `homes1ckal1en`, com avatar `ed.jpg`. O botão `+ Adicionar` permite incluir outros nomes; essa lista fica salva no navegador que a criou.

Para adicionar avatares adicionais, a versão seguinte pode oferecer uma configuração de imagem por jogador. Nesta primeira versão, jogadores sem imagem personalizada recebem iniciais.

## Achievement inicial

- Nome: Bowser Disposer
- Jogo: Super Mario World
- Game ID: 228
- Achievement ID: 607036
- URL: https://retroachievements.org/achievement/607036

A consulta usa `API_GetAchievementUnlocks.php` e procura o nome do usuário na lista de desbloqueios. A API retorna até 500 resultados por página; o site pagina os resultados até encontrar o jogador ou alcançar o total informado. Isso pode exigir várias chamadas quando o usuário não está entre os primeiros resultados.
