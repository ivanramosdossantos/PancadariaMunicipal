# Indicações na planilha

Cada envio aparece na aba privada `Indicações` com um **Número da indicação**, a partir de `1001`. O jogador informa esse número na descrição do Pix. Procure por ele na planilha para conferir o pagamento e atualizar a coluna **Pix**. O protocolo interno identifica tentativas repetidas. A propriedade `ULTIMA_INDICACAO` é criada pelo script e guarda o último número reservado.

1. Abra um projeto no [Google Apps Script](https://script.google.com/) e cole o conteúdo de `Code.gs`.
2. Em **Configurações do projeto → Propriedades do script**, crie `PLANILHA_ID` com o trecho entre `/d/` e `/edit` do link da planilha. Mantenha a planilha privada.
3. Em **Implantar → Nova implantação → Aplicativo da Web**, selecione **Executar como eu** e **Quem pode acessar → Qualquer pessoa** para aceitar jogadores sem login. Autorize o acesso à planilha. A implantação recebe apenas os campos do formulário e responde com o protocolo.
4. Copie a URL que termina em `/exec` para `DESTINO` em `src/indicacoes.js`. A URL da implantação é pública. O identificador da planilha fica nas propriedades do script.
5. Faça uma indicação de teste e verifique a mensagem no jogo e a linha na planilha antes de usar em produção.

Para atualizar a integração existente e manter a URL, use **Implantar → Gerenciar implantações → Editar → Nova versão**.

## Domínio de produção e atualização obrigatória

O formulário em `https://pancadariamunicipal.com.br` envia `origem=location.origin` no POST. O Apps Script precisa incluir esse domínio em `ORIGENS` (também o endereço `www` se usado). Sem isso, o envio é rejeitado com `Solicitação inválida.` e o jogador não recebe número de indicação.

**Atenção: alterar `integracoes/google-sheets/Code.gs` no GitHub NÃO atualiza o Apps Script publicado.** Para aplicar a correção:

1. Acesse o projeto correspondente no [Apps Script](https://script.google.com/home/projects), abra `Code.gs` e substitua o bloco `ORIGENS` pelo bloco atualizado deste repositório (ou cole o arquivo inteiro).
2. Salve o projeto. Em **Implantar → Gerenciar implantações**, selecione a implantação do aplicativo da Web, clique no lápis, selecione **Versão: Nova versão** e clique **Implantar**. Mantenha a URL /exec atual; confirme **Executar como: eu** e acesso **Qualquer pessoa**.
3. Confirme que `PLANILHA_ID` continua configurada em **Configurações do projeto → Propriedades do script**. A planilha privada fica em `https://docs.google.com/spreadsheets/d/<PLANILHA_ID>/edit`.
4. No site de produção abra **Indicar lutador**, preencha três campos com uma indicação de teste e envie. O site deve exibir um número (1001 ou superior). Confira uma nova linha na aba **Indicações**, com o mesmo número. Um envio repetido com mesmo protocolo não pode duplicar linha.

O endpoint de `/exec` é usado apenas para receber POST; abrir esse link diretamente no navegador não mostra as indicações.
