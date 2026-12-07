# Receitas — Irmãos Kehdi (Etapa 1 + Etapa 2 + Etapa 3)

App web de **custo de produção com perdas**, **tabela nutricional provisória**, **rótulo oficial (PDF)**, **avisos de alergênicos/lactose/glúten automáticos**, **fluxo de aprovação**, **relatórios (PDF/Excel)**, **fotos de ingrediente/rótulo** e **leitura assistida da tabela nutricional por IA** de receitas, com cadastro de ingredientes, login multiusuário e histórico/auditoria de alterações.

> ⚠️ Etapas 1, 2 e 3 concluídas (base de dados/cálculo/cadastro + rótulo/aprovação/relatórios + fotos/leitura assistida por IA/importação TACO). **Antes de usar a Etapa 3 em produção**, veja "Checklist de go-live" no final deste README.

## Link de teste

**https://app-receitas-web-tawny.vercel.app**

Login do administrador inicial:
- **E-mail:** `admin@irmaoskehdi.com.br`
- **Senha provisória:** `TrocarSenha123!`

**Troque essa senha assim que possível.** A troca de senha ainda não tem uma tela própria; por ora, para trocar, peça para eu (ou quem tiver acesso ao banco) atualizar o hash da senha, ou recrie o usuário em "Usuários" com uma senha nova e desative o antigo.

## Como testar a Etapa 2 (rótulo, aprovação e relatórios)

Abaixo estão os 4 casos de teste do briefing da Etapa 2, com o passo a passo para conferir cada um no ambiente de teste (também cobertos por testes automatizados em `src/lib/rotulo/__tests__/briefing-casos-etapa2.test.ts`).

### Caso 1 — bandeja de frios: avisos automáticos corretos

1. Abra uma receita de exemplo próxima desse perfil (alto sódio/gordura saturada, com leite e soja) em **Receitas → ver**, ou crie uma nova com ingredientes assim.
2. Vá na aba **Rótulo** da receita e confira o Painel de Conformidade e as "Declarações calculadas automaticamente".
3. Esperado: lupa frontal com **"ALTO EM SÓDIO"** e **"ALTO EM GORDURA SATURADA"**, sem alerta de açúcar; alergênicos citando leite ("contém" + "derivados") e soja ("derivados"); **"CONTÉM LACTOSE"**; **"NÃO CONTÉM GLÚTEN"**.
4. Aprove a receita (perfil Administrador ou Aprovador) e baixe o **Rótulo oficial (PDF)** para conferir que os mesmos avisos aparecem impressos.

### Caso 2 — ingrediente sem tabela nutricional: rótulo oficial bloqueado

1. Cadastre ou edite um ingrediente **sem preencher os dados nutricionais** (deixe em branco).
2. Use esse ingrediente em uma receita e abra a aba **Rótulo**.
3. Esperado: o Painel de Conformidade lista **"Rotulagem nutricional (tabela)"** como item ausente/obrigatório, e os links de **Rótulo oficial (PDF)** ficam bloqueados (aparece "Rótulo oficial (PDF) — bloqueado").

### Caso 3 — editar ingrediente: receita aprovada vira "precisa revisar"

1. Aprove uma receita (status fica **Aprovado**).
2. Edite o preço ou um dado nutricional de **um ingrediente usado nessa receita** (em **Ingredientes**).
3. Volte na receita: esperado que o status mude automaticamente para **"Precisa revisar"**.

### Caso 4 — perfil Consulta: só vê aprovados e sem custo

1. Em **Usuários**, crie (ou use) um usuário com perfil **Consulta** (sem marcar "Liberar visualização de custos").
2. Saia e entre com esse usuário.
3. Esperado: na lista de **Receitas**, só aparecem receitas com status **Aprovado** (rascunhos/em revisão ficam ocultos); em nenhuma tela aparecem valores de custo.

### Relatórios (PDF/Excel)

- **Ficha técnica (PDF):** na aba Rótulo de qualquer receita, botão "Baixar ficha técnica (PDF)".
- **Rótulo oficial (PDF):** mesma aba, nos tamanhos A4/A5/A6/10x15 cm (só habilitado quando a Conformidade permite).
- **Exportar Excel:** botão no topo da lista de **Receitas**, gera uma planilha com todas as receitas e seus dados.

### Configurações usadas pelos cálculos acima

- **Empresa → Dados da empresa:** razão social, CNPJ, endereço e país de origem (usados na identificação do fabricante no rótulo).
- **Regras legais:** valores de referência (VDR, arredondamento, limites da lupa frontal) usados em todos os cálculos — edite lá se alguma norma mudar, sem precisar mexer no código.

## Como testar a Etapa 3 (fotos e leitura assistida de rótulos)

Abaixo estão os 4 casos de teste do briefing da Etapa 3. Os casos de lógica pura (EAN-13, coerência porção/100g, lacuna da TACO, destaque de baixa confiança) também têm testes automatizados em `src/lib/leitura-ia/__tests__/briefing-casos-etapa3.test.ts`; os que dependem de upload de foto e de uma chamada real à IA precisam do passo a passo manual abaixo.

**Pré-requisito:** as variáveis `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `ANTHROPIC_API_KEY` precisam estar configuradas (ver "Configuração da Etapa 3" logo abaixo). Sem elas, os botões de foto e de "Ler com IA" mostram um erro claro em vez de travar o resto do app.

### Caso 1 — foto do rótulo do salame (393 kcal, porção de 40g): divergência é avisada

1. Em **Ingredientes → editar** um ingrediente, na seção "Leitura assistida da tabela nutricional (IA)", envie uma foto nítida de um rótulo nutricional (pode ser a de um salame, com 393 kcal/100g e porção de 40g, ou qualquer rótulo real à mão) e clique em **Ler com IA**.
2. A foto enviada fica visível ao lado dos campos lidos.
3. Esperado: se os valores "por porção" lidos não forem proporcionais aos valores "por 100g" (dentro de uma margem de tolerância), ou se o kcal não bater com a conta de 4 kcal/g (carboidrato/proteína) e 9 kcal/g (gordura), aparece um aviso de divergência — e mesmo assim nada é salvo automaticamente.

### Caso 2 — código de barras EAN-13: válido aceito, dígito trocado recusado

1. No mesmo formulário do ingrediente, no campo **Código de barras**, digite `7898215150138` e salve: esperado **aceito** (dígito verificador correto).
2. Troque um dígito do meio (ex.: `7898215150148`) e tente salvar: esperado **recusado**, com mensagem pedindo para conferir o código impresso (a leitura do código de barras pela foto, quando usada, é sempre pedida como confirmação — nunca aplicada sozinha).

### Caso 3 — ingrediente importado da TACO sem açúcares adicionados: lacuna sinalizada

1. Em **Ingredientes**, como Administrador, clique em **Importar da TACO** (tabela brasileira de composição de alimentos, 4ª edição, NEPA/UNICAMP — uso livre com citação da fonte; a versão e a fonte ficam gravadas em cada ingrediente importado).
2. Abra um dos ingredientes importados (ex.: leite, ovo, farinha) e use-o em uma receita.
3. Esperado: como a TACO não publica "açúcares adicionados" (nem gorduras saturadas/trans para alimentos in natura), esses campos ficam **vazios** (nunca estimados) e aparecem como lacuna na aba Rótulo da receita, com link direto para completar manualmente a partir do rótulo do fornecedor — e o **Rótulo oficial (PDF)** fica bloqueado até isso ser preenchido (mesma regra da Etapa 2, Caso 2).

### Caso 4 — leitura com baixa confiança: nada é salvo sem confirmação

1. Envie uma foto de rótulo desfocada, mal enquadrada ou de difícil leitura e clique em **Ler com IA**.
2. Esperado: os campos que a IA leu com baixa confiança aparecem destacados (cor de alerta) ao lado da foto, pedindo revisão.
3. Só depois de revisar e clicar em **Confirmar e salvar** os dados entram no cadastro do ingrediente — marcados com origem "rótulo (foto)", data e usuário que confirmou. Fechar a tela ou não clicar em confirmar não salva nada.

### Consulta opcional ao Open Food Facts

Na mesma tela, informando um código de barras já válido, é possível clicar em **Consultar Open Food Facts** para trazer dados de uma base colaborativa pública (sem custo, sem chave). O resultado aparece sempre identificado como **"dado colaborativo, confirme"** e só é aplicado ao formulário se o usuário clicar em usar — nunca automaticamente.

## Configuração da Etapa 3 (variáveis de ambiente)

Além de `DATABASE_URL` e `AUTH_SECRET` (Etapa 1), a Etapa 3 precisa de três novas variáveis — já documentadas com instruções em `.env.example` — configuradas tanto localmente (`.env`) quanto na Vercel (Project → Settings → Environment Variables):

- **`SUPABASE_URL`** e **`SUPABASE_SERVICE_ROLE_KEY`** — painel do Supabase → Project Settings → API. É necessário criar um **bucket de Storage** (por exemplo `fotos-receitas`) no mesmo projeto Supabase já usado para o banco de dados, antes de testar o upload de fotos. Use a chave **service_role** (nunca a `anon`) — ela só é usada no servidor, nunca enviada ao navegador.
- **`ANTHROPIC_API_KEY`** — gerada em console.anthropic.com. Usada só no servidor, para a leitura assistida por IA da tabela nutricional.

Variáveis opcionais (também documentadas em `.env.example`, comentadas): modelo de IA usado (`ANTHROPIC_MODEL_VISAO`), limite diário de leituras por usuário (`LEITURA_IA_LIMITE_DIARIO_POR_USUARIO`, padrão 20) e preços da Anthropic por milhão de tokens, caso se queira ver o custo estimado em USD de cada leitura no log interno (sem isso, só a contagem de tokens fica registrada — nenhum custo é inventado/estimado sem essa configuração explícita).

### Importar a base TACO

Com `DATABASE_URL` configurada, rode:

```powershell
npm run importar:taco
```

Isso cadastra (ou atualiza, se já existirem) os ingredientes genéricos da TACO incluídos no app (ovos, leite, farinhas, legumes, frutas), sempre com a fonte e a versão gravadas, e nunca sobrepõe um ingrediente que o usuário já tenha editado manualmente.

## Como o app está organizado

- **Next.js** (site + lógica) publicado na **Vercel** (hospedagem).
- **Banco de dados PostgreSQL** no **Supabase** (onde ficam os ingredientes, receitas, usuários, histórico e as regras legais).
- Os dois serviços têm **camada gratuita**, usada aqui.

## Convidar uma nova pessoa (usuário)

Só um Administrador pode fazer isso:

1. Entre no app e vá em **Usuários** no menu.
2. Preencha nome, e-mail, perfil (Administrador / Editor / Consulta) e uma senha provisória (peça para a pessoa trocar depois).
3. Marque "Liberar visualização de custos" se quiser que um perfil Consulta veja os custos (por padrão, Consulta não vê).

Não existe cadastro aberto — só quem for convidado por um Administrador consegue entrar.

## Como publicar uma atualização do app

O código-fonte desta versão foi publicado diretamente na Vercel (sem repositório Git). Para qualquer alteração futura de código, a forma recomendada é:

1. Colocar o projeto em um repositório Git (GitHub, por exemplo) — isso facilita muito futuras atualizações e revisões.
2. Conectar esse repositório ao projeto `app-receitas-web` na Vercel (Vercel → Project → Settings → Git).
3. A partir daí, toda alteração enviada ao repositório gera uma nova publicação automaticamente.

Enquanto isso não for feito, qualquer alteração de código precisa ser publicada manualmente (como foi feito nesta primeira versão).

## Backup e restauração dos dados

Os dados (ingredientes, receitas, preços, usuários, histórico) ficam no banco Supabase, não no código.

- **Backup:** no painel do Supabase (supabase.com → seu projeto → Database → Backups), a camada gratuita mantém backups diários por um período limitado. Para um backup manual a qualquer momento, pode-se usar a opção de exportar/backup do próprio painel do Supabase.
- **Restauração:** também pelo painel do Supabase, na mesma área de Backups, escolhendo o ponto no tempo para restaurar.
- **Nunca** apagar ou recriar o projeto Supabase sem backup — isso apagaria todos os dados cadastrados.

## Custos de hospedagem

Nesta Etapa 1, tudo está nas camadas gratuitas:

- **Vercel (Hobby/grátis):** suficiente para o uso atual (ambiente de teste, poucos usuários).
- **Supabase (Free):** banco gratuito com limite de armazenamento e de "pausa" do banco após longos períodos de inatividade (o banco "acorda" sozinho no primeiro acesso, pode levar alguns segundos).

Se o uso crescer (mais usuários simultâneos, mais dados, necessidade do banco nunca pausar), os dois serviços têm planos pagos — não é necessário decidir isso agora.

## Proteção de acesso do link da Vercel

O projeto na Vercel tem uma proteção extra opcional chamada "Vercel Authentication" / "Deployment Protection", que pode pedir login com conta Vercel para abrir o link, mesmo com o login do próprio app já existindo. Se algum convidado para testar relatar que não consegue abrir o link, verifique em **Vercel → Project → Settings → Deployment Protection** e desative ali (essa é uma configuração que só o dono do projeto deve alterar, por isso não mexi nela automaticamente).

## Ambiente de teste vs. produção

Por enquanto existe apenas **um** ambiente (o link acima), usado como ambiente de teste, com dados de exemplo. Quando o uso em produção começar de fato, recomenda-se criar um segundo projeto na Vercel e um segundo banco no Supabase, exclusivos para produção, mantendo este como teste/homologação permanente.

## Checklist de go-live (revisar antes de usar em produção)

Itens que precisam de decisão/revisão de uma pessoa responsável antes de abrir o app para uso real (não só teste), especialmente por causa das novas funcionalidades da Etapa 3 (fotos, IA, importação de dados externos):

- [ ] **Usuários e perfis:** revisar a lista de usuários cadastrados, remover contas de teste, confirmar que cada pessoa está com o perfil correto (Administrador / Editor / Consulta) e que só quem deveria tem "Liberar visualização de custos" marcado.
- [ ] **Senha do administrador inicial:** trocar a senha provisória (`TrocarSenha123!`) — ver seção "Link de teste" acima.
- [ ] **Backup testado:** fazer um backup manual pelo painel do Supabase (Database → Backups) e **testar a restauração** ao menos uma vez antes de confiar nos dados em produção; confirmar o período de retenção do plano contratado.
- [ ] **Bucket de Storage do Supabase:** confirmar que o bucket de fotos está configurado como privado (ou com acesso controlado, conforme a política da empresa) e não público por engano, já que pode conter fotos de rótulos de fornecedores.
- [ ] **Chave da Anthropic:** confirmar que `ANTHROPIC_API_KEY` está configurada **só** nas variáveis de ambiente do servidor (nunca em código ou no navegador), e definir um limite de gasto/orçamento na conta Anthropic compatível com o volume esperado de leituras.
- [ ] **Regras legais conferidas por responsável técnico:** um nutricionista ou responsável técnico deve revisar os valores em **Regras legais** (VDR, arredondamento, limites da lupa frontal) e confirmar que refletem a norma vigente (RDC nº 429/2020 e IN nº 75/2020, ou a que estiver em vigor) antes de qualquer rótulo oficial ser usado comercialmente.
- [ ] **Leitura por IA é sempre revisão humana:** reforçar com a equipe que toda leitura assistida por foto é uma *sugestão* — nenhum dado de rótulo deve ser usado comercialmente sem a confirmação humana explícita (o app já bloqueia o salvamento automático, mas o processo de trabalho da equipe deve respeitar isso).
- [ ] **Dados importados da TACO/Open Food Facts:** confirmar com a equipe que ingredientes importados dessas bases são tratados como ponto de partida, não como dado final — especialmente os campos que ficam em branco (açúcares adicionados, gorduras saturadas/trans em alguns itens), que precisam ser completados a partir do rótulo real do fornecedor antes de gerar um rótulo oficial.
- [ ] **Licença de uso da TACO:** a Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição, NEPA/UNICAMP, é de uso livre mediante citação da fonte — manter essa citação visível onde os dados importados aparecerem (já incluída no campo de origem de cada ingrediente importado).
- [ ] **Ambiente de produção separado:** criar um segundo projeto Vercel + banco Supabase exclusivos para produção (ver seção anterior), em vez de usar o ambiente de teste para dados reais.
