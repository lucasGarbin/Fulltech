/* Missão, Visão e Valores */
const VALUES = [
  { num: "V.01", title: "Ética", text: "Valorizamos o respeito, a transparência e a honestidade em todas as nossas relações internas e externas." },
  { num: "V.02", title: "Comprometimento", text: "Somos apaixonados pelo que fazemos. Agimos com lealdade, pertencimento e dedicação total aos objetivos dos nossos clientes." },
  { num: "V.03", title: "Inovação", text: "Acreditamos que a evolução constante dos produtos, processos e modelos de negócio é essencial. Incentivamos a criatividade e a melhoria contínua." },
];

export default function Valores() {
  return (
    <section className="mvv">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="eyebrow eyebrow--dark"><span className="eyebrow__bar" />Diretrizes corporativas</p>
            <h2 className="section-title">Missão, visão<br />e valores</h2>
          </div>
          <p className="section-lead">
            Os princípios que orientam cada projeto, cada atendimento e cada
            decisão da Fulltech Equipamentos.
          </p>
        </div>

        <div className="mvv-grid">
          <article className="mvv-card">
            <p className="mvv-card__tag">Missão</p>
            <h3>Ser a grande referência</h3>
            <p>
              Ser a grande referência no mercado de tecnologia, oferecendo agilidade
              no atendimento, suporte de excelência e inovações constantes para
              impulsionar o sucesso dos nossos clientes.
            </p>
          </article>
          <article className="mvv-card">
            <p className="mvv-card__tag">Visão</p>
            <h3>Soluções inteligentes</h3>
            <p>
              Entregar soluções inteligentes e personalizadas em produtos e serviços,
              permitindo que empresas alcancem sua máxima performance por meio da
              inovação, tecnologia e ética.
            </p>
          </article>
        </div>

        <div className="mvv-values">
          {VALUES.map((v) => (
            <article key={v.num} className="mvv-value">
              <p className="mvv-value__num">{v.num}</p>
              <h4>{v.title}</h4>
              <p>{v.text}</p>
            </article>
          ))}
        </div>

        {/* NOVA SUBSEÇÃO: CANAL DE INTEGRIDADE E DENÚNCIAS */}
        <div className="integrity-channel">
          <h3 className="integrity-title">Canal de Integridade e Denúncias</h3>
          <div className="integrity-content">
            <p>
              A Fulltech Equipamentos LTDA EPP mantém o compromisso com a ética, a
              transparência e a integridade em todas as suas atividades —
              especialmente no relacionamento com órgãos públicos, licitações,
              fornecedores, clientes e equipes.
            </p>
            <p>
              Este espaço é destinado ao relato seguro e confidencial de condutas
              que possam violar nossos princípios éticos, diretrizes anticorrupção
              ou normas aplicáveis, tais como suborno, fraude, manipulação de
              registros ou testes, conflito de interesses, assédio ou qualquer
              irregularidade.
            </p>
            <p>
              Você pode registrar o seu relato de forma anônima ou identificada.
              Todos os envios são tratados com sigilo, critério e seriedade, com
              vedação expressa a qualquer tipo de retaliação contra quem relata de
              boa-fé.
            </p>
          </div>
          <div className="integrity-action">
            <a 
              href="/denuncia" 
              className="btn btn-report"
              onClick={(e) => {
                e.preventDefault();
                window.location.href = "/#/denuncia";
              }}
            >
              DENUNCIE AQUI
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
