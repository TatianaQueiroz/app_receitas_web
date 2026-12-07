# Receitas — Irmãos Kehdi (Etapa 1 + Etapa 2)

App web de **custo de produção com perdas**, **tabela nutricional provisória**, **rótulo oficial (PDF)**, **avisos de alergênicos/lactose/glúten automáticos**, **fluxo de aprovação** e **relatórios (PDF/Excel)** de receitas, com cadastro de ingredientes, login multiusuário e histórico/auditoria de alterações.

> ⚠️ Etapas 1 e 2 concluídas (base de dados/cálculo/cadastro + rótulo/aprovação/relatórios). Fotos e leitura automática de rótulo de fornecedor ficam para a Etapa 3 — ainda **não iniciada**.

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
