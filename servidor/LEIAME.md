# Servidor do piloto

Servidor pequeno para os 5 do piloto usarem os mesmos dados. Guarda tudo num arquivo SQLite e
serve as telas do aplicativo. Usa só o Python 3 que já vem no Linux: nada para instalar.

O modelo de dados está explicado em [`docs/MODELO_DE_DADOS.md`](../docs/MODELO_DE_DADOS.md).

## Piloto num computador da Engenharia (Windows), sem depender da TI

1. Instale o Python 3 em [python.org/downloads](https://www.python.org/downloads/). Na instalação, marque
   **"Add python.exe to PATH"**.
2. Baixe o repositório (botão verde **Code > Download ZIP** no GitHub) e descompacte numa pasta fixa,
   por exemplo `C:\SistemaEngenharia`.
3. Dê dois cliques em `servidor\cadastrar-piloto.bat`. Ele pede uma senha inicial (a mesma para
   todos) e cadastra Arthur, André, Marcos, Gustavo e Murilo.
4. Dê dois cliques em `servidor\iniciar-piloto.bat`. A janela mostra o endereço para os colegas,
   por exemplo `http://192.168.0.15:8080`. Deixe a janela aberta.
5. Na primeira vez, o Windows pergunta sobre o Firewall: permita em **redes privadas**.
6. Os colegas abrem o endereço no navegador do computador ou do celular (na mesma rede da fábrica).

O banco fica em `servidor\dados\engenharia.db`. Copie esse arquivo de vez em quando para uma pasta
segura (com o servidor desligado), ou use o botão **Salvar cópia** do aplicativo.

Neste modo não há HTTPS: os avisos aparecem com o aplicativo aberto. Os avisos com o aplicativo
fechado chegam quando a TI levar o sistema para o servidor dela, com HTTPS.

Quando o computador for desligado, o sistema fica fora do ar. Para o piloto, use um computador que
fique ligado no expediente.

## Instalar no servidor Linux

```bash
git clone https://github.com/Engmecandre/folha-projeto-si.git
cd folha-projeto-si
```

## Cadastrar as pessoas

Cada comando pede a senha duas vezes (mínimo 6 caracteres). A senha é guardada com hash, nunca em texto.

```bash
python3 servidor/servidor.py usuario-novo "Nome da Pessoa"
python3 servidor/servidor.py usuario-novo "Nome do Comercial" --perfil Comercial
python3 servidor/servidor.py usuarios                      # lista quem está cadastrado
python3 servidor/servidor.py usuario-senha "Nome da Pessoa"  # troca a senha
python3 servidor/servidor.py usuario-desativar "Nome"        # impede de entrar, mantém o histórico
```

Perfis: `Engenharia` (edita tudo, padrão), `Aprovador` (aprova gates e comenta), `Comercial` (só lê).

## Iniciar

```bash
python3 servidor/servidor.py servir --porta 8080
```

Abra `http://<endereço-do-servidor>:8080` no navegador. O banco fica em `servidor/dados/engenharia.db`
(mude com `--banco /caminho/arquivo.db` ou a variável `SI_BANCO`).

Para iniciar junto com o Linux, um serviço do systemd:

```ini
# /etc/systemd/system/engenharia-si.service
[Unit]
Description=Sistema da Engenharia de Produto (SI)
After=network.target

[Service]
WorkingDirectory=/opt/folha-projeto-si
ExecStart=/usr/bin/python3 servidor/servidor.py servir --porta 8080 --https
Restart=always
User=engenharia

[Install]
WantedBy=multi-user.target
```

## HTTPS (necessário para notificações)

As notificações com o aplicativo fechado (etapa 4) só funcionam em endereço HTTPS. Coloque um
proxy na frente (Caddy ou Nginx) com certificado e use `--https`, que marca o cookie de login como seguro.

Exemplo com Caddy (certificado automático):

```
engenharia.suaempresa.com.br {
    reverse_proxy localhost:8080
}
```

## Integração com o sistema de pedidos (TI)

Defina um segredo e inicie o servidor com ele:

```bash
SI_TOKEN_INTEGRACAO='um-segredo-longo' python3 servidor/servidor.py servir --porta 8080
```

O sistema de pedidos envia `POST /api/pedido-especial` com `Authorization: Bearer um-segredo-longo`.
Formato em [`docs/MODELO_DE_DADOS.md`](../docs/MODELO_DE_DADOS.md#contrato-do-pedido-especial-etapa-5).

## Cópia de segurança

O banco é um único arquivo. Para copiar com o servidor ligado:

```bash
sqlite3 servidor/dados/engenharia.db ".backup '/caminho/backup-$(date +%F).db'"
```

## Trazer os dados da demonstração

No aplicativo da demonstração (GitHub Pages), clique em **Salvar cópia** no rodapé. Depois, entre no
servidor do piloto e clique em **Abrir cópia** com esse arquivo. Os dados vão para o banco da equipe.
