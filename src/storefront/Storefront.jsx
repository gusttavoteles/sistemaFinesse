import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import logoUrl from '../assets/finesse-logo-loja.png'

const WHATSAPP_NUMBER = '5562982593182'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const fallbackImage = 'https://raw.githubusercontent.com/gusttavoteles/finessejoias/main/images/aneis.jpg'

function money(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function whatsappUrl(product) {
  const message = product
    ? product.currentStock > 0
      ? `Olá, Finesse! Tenho interesse na peça ${product.name}, por ${money(product.price)}, que vi no site. Ainda está disponível?`
      : `Olá, Finesse! Vi a peça ${product.name} no site e gostaria de saber se haverá reposição.`
    : 'Olá, Finesse! Vim pelo site e gostaria de conhecer as joias em Prata 925.'
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3.5 10h12m-5-5 5 5-5 5" /></svg>
}


function CloseIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20"><path d="m4.5 4.5 11 11m0-11-11 11" /></svg>
}

function ChevronIcon({ direction }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20"><path d={direction === 'left' ? 'm12.5 4-6 6 6 6' : 'm7.5 4 6 6-6 6'} /></svg>
}

function WhatsappIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3.2a8.7 8.7 0 0 0-7.5 13.1L3.2 20.8l4.6-1.2A8.7 8.7 0 1 0 12 3.2Zm0 1.6a7.1 7.1 0 1 1-3.7 13.2l-.3-.2-2.4.6.7-2.3-.2-.3A7.1 7.1 0 0 1 12 4.8Zm-2.6 3.4c-.2 0-.4.1-.6.3-.2.3-.8.8-.8 2s.9 2.3 1 2.5c.1.2 1.7 2.7 4.2 3.7 2 .8 2.5.6 2.9.6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1.1.1-1.2l-.4-.2-1.4-.7c-.2-.1-.4-.1-.5.1l-.6.8c-.1.2-.3.2-.5.1-.9-.4-1.7-.9-2.4-1.9-.2-.3 0-.3.2-.6l.3-.4c.1-.1.1-.3 0-.4l-.7-1.6c-.1-.3-.3-.3-.4-.3Z" /></svg>
}

/* Janela de detalhes: fotos, descrição e pedido pelo WhatsApp */
function ProductModal({ product, onClose }) {
  const photos = useMemo(() => {
    const list = Array.isArray(product.images) && product.images.length ? product.images : [product.imageUrl].filter(Boolean)
    return [...new Set(list)]
  }, [product])
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState({})
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const touchStart = useRef(null)
  const count = photos.length
  const go = useCallback((step) => setIndex((current) => (current + step + count) % Math.max(count, 1)), [count])
  const available = product.currentStock > 0

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const scrollY = window.scrollY
    document.body.classList.add('modal-open')
    closeRef.current?.focus()
    function onKey(event) {
      if (event.key === 'Escape') { event.preventDefault(); onClose() }
      else if (event.key === 'ArrowLeft' && count > 1) go(-1)
      else if (event.key === 'ArrowRight' && count > 1) go(1)
      else if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll('a[href],button:not([disabled])')]
        if (!focusable.length) return
        const first = focusable[0], last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('modal-open')
      window.scrollTo(0, scrollY)
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [onClose, go, count])

  function onTouchStart(event) { touchStart.current = event.touches[0].clientX }
  function onTouchEnd(event) {
    if (touchStart.current == null || count < 2) return
    const delta = event.changedTouches[0].clientX - touchStart.current
    touchStart.current = null
    if (Math.abs(delta) > 45) go(delta < 0 ? 1 : -1)
  }

  const current = photos[index]
  const material = [...new Set([product.material, product.purity ? `Prata ${product.purity}` : 'Prata 925'].filter(Boolean))].join(' · ')
  return (
    <div className="product-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title" ref={dialogRef}>
        <button className="modal-close" type="button" ref={closeRef} onClick={onClose} aria-label="Fechar janela"><CloseIcon /></button>
        <div className="modal-gallery">
          <div className="modal-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            {current && !failed[current] ? <img key={current} src={current} alt={`${product.name} — foto ${index + 1} de ${count}`} onError={() => setFailed((state) => ({ ...state, [current]: true }))} /> : <div className="product-image-fallback"><span>F</span><small>FINESSE · 925</small></div>}
            {count > 1 && <>
              <button className="modal-arrow prev" type="button" onClick={() => go(-1)} aria-label="Foto anterior"><ChevronIcon direction="left" /></button>
              <button className="modal-arrow next" type="button" onClick={() => go(1)} aria-label="Próxima foto"><ChevronIcon direction="right" /></button>
              <span className="modal-counter" aria-live="polite">{index + 1} / {count}</span>
            </>}
          </div>
          {count > 1 && <div className="modal-thumbs" role="group" aria-label="Fotos da peça">{photos.map((photo, photoIndex) => <button key={photo} type="button" className={photoIndex === index ? 'active' : ''} aria-label={`Ver foto ${photoIndex + 1}`} aria-current={photoIndex === index} onClick={() => setIndex(photoIndex)}><img src={photo} alt="" loading="lazy" /></button>)}</div>}
        </div>
        <div className="modal-info">
          <span className="product-category">{product.category || 'PRATA 925'}</span>
          <h2 id="product-modal-title">{product.name}</h2>
          <p className="modal-material">{material}</p>
          <p className="modal-price">{money(product.price)}</p>
          <span className={available ? 'product-status inline' : 'product-status sold-out inline'}>{available ? 'Disponível' : 'Esgotada'}</span>
          {product.description && <p className="modal-description">{product.description}</p>}
          <a className="modal-whatsapp" href={whatsappUrl(product)} target="_blank" rel="noreferrer"><WhatsappIcon />{available ? 'Fazer pedido no WhatsApp' : 'Perguntar sobre reposição'}</a>
          <button className="modal-secondary" type="button" onClick={onClose}>Continuar vendo a coleção</button>
          {count > 1 && <small className="modal-hint">Use as setas ou deslize para ver todas as fotos.</small>}
        </div>
      </div>
    </div>
  )
}

export default function Storefront() {
  const [products, setProducts] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [activeCategory, setActiveCategory] = useState('Todos')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [catalogError, setCatalogError] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const closeModal = useCallback(() => setSelectedProduct(null), [])

  useEffect(() => {
    let alive = true
    async function loadCatalog() {
      setLoading(true)
      setCatalogError(false)
      if (!supabaseUrl || !supabaseAnonKey) {
        setCatalogError(true)
        setLoading(false)
        return
      }
      try {
        const response = await fetch(`${supabaseUrl}/functions/v1/public-catalog`, {
          headers: { apikey: supabaseAnonKey, Accept: 'application/json' },
        })
        if (!response.ok) throw new Error('Catálogo indisponível')
        const result = await response.json()
        if (alive) {
          const nextProducts = Array.isArray(result.products) ? result.products : []
          setProducts(nextProducts)
          setCategoryOptions([...new Set(nextProducts.map((product) => product.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')))
        }
      } catch {
        if (alive) setCatalogError(true)
      } finally {
        if (alive) setLoading(false)
      }
    }
    loadCatalog()
    return () => { alive = false }
  }, [catalogAttempt])

  const visibleProducts = useMemo(() => products.filter((product) => {
    const categoryMatches = activeCategory === 'Todos' || product.category?.toLocaleLowerCase('pt-BR') === activeCategory.toLocaleLowerCase('pt-BR')
    const searchMatches = `${product.name} ${product.category || ''} ${product.description || ''}`.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR'))
    return categoryMatches && searchMatches
  }), [products, activeCategory, search])

  const featured = products.find((product) => product.imageUrl) || null

  return (
    <div className="storefront">
      <a className="skip-link" href="#colecao">Pular para a coleção</a>
      <div className="store-topline"><span>PRATA 925 · FEITO PARA ACOMPANHAR VOCÊ</span><a href={whatsappUrl()} target="_blank" rel="noreferrer">Atendimento pelo WhatsApp <ArrowIcon /></a></div>
      <header className="store-header">
        <a className="store-brand" href="#inicio" aria-label="Finesse Joias, início"><img className="brand-logo" src={logoUrl} alt="Finesse — Joias em prata 925" /></a>
        <span className="store-title" aria-hidden="true">FINESSE</span>
        <button className="store-menu-toggle" aria-expanded={menuOpen} aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Fechar' : 'Menu'}</button>
        <nav className={menuOpen ? 'store-nav is-open' : 'store-nav'} aria-label="Navegação principal">
          <a href="#colecao" onClick={() => setMenuOpen(false)}>Coleção</a><a href="#essencia" onClick={() => setMenuOpen(false)}>Nossa essência</a>
          <a className="store-nav-cta" href={whatsappUrl()} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>Fale com a Finesse <ArrowIcon /></a>
        </nav>
      </header>

      <main>
        <section className="store-hero" id="inicio">
          <div className="hero-copy">
            <span className="store-eyebrow"><i /> JOIAS QUE CONTAM A SUA HISTÓRIA</span>
            <h1>O detalhe que<br />faz <em>ser você.</em></h1>
            <p>Prata 925 para os dias comuns, os momentos especiais e tudo que merece ser lembrado.</p>
            <div className="hero-links"><a className="store-button" href="#colecao">Descubra a coleção <ArrowIcon /></a><span>Design atemporal · Brilho para sempre</span></div>
            <div className="hero-footnote"><span>01 — 06</span><span className="hero-rule" /><span>FINESSE · PRATA 925</span></div>
          </div>
          <div className="hero-art" style={{ '--hero-image': `url("${featured?.imageUrl || fallbackImage}")` }}>
            <div className="hero-art-overlay" /><span className="hero-caption">PRATA DE LEI · 925</span><span className="hero-vertical">FINESSE JOIAS</span>
            {featured && <div className="featured-tag"><span>EM DESTAQUE</span><strong>{featured.name}</strong><small>{money(featured.price)}</small></div>}
          </div>
          <span className="hero-side-note">FEITO PARA DURAR. ESCOLHIDO POR VOCÊ.</span>
        </section>

        <section className="store-marquee" aria-label="Sobre a Finesse"><span>PRATA 925</span><i>✳</i><span>BELEZA EM CADA DETALHE</span><i>✳</i><span>FEITO PARA DURAR</span><i>✳</i><span>PRATA 925</span></section>

        <section className="collection-section" id="colecao">
          <div className="section-intro"><div><span className="store-eyebrow">A CURADORIA FINESSE</span><h2>Encontre a sua <em>próxima favorita.</em></h2></div><p>Peças para combinar com quem você é — e com todas as versões que ainda vai descobrir.</p></div>
          <div className="collection-toolbar">
            <div className="category-tabs" role="group" aria-label="Filtrar por categoria">{['Todos', ...categoryOptions].map((category) => <button key={category} aria-pressed={activeCategory === category} className={activeCategory === category ? 'category-tab active' : 'category-tab'} onClick={() => setActiveCategory(category)}>{category}</button>)}</div>
            <label className="store-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar joias" aria-label="Buscar joias" /></label>
          </div>

          {loading ? <div className="catalog-state"><span className="catalog-spinner" />Preparando a coleção para você…</div> : catalogError ? <div className="catalog-state catalog-error"><span>O catálogo está passando por uma atualização.</span><p>Enquanto isso, fale com a gente para conhecer as peças disponíveis.</p><a className="store-button" href={whatsappUrl()} target="_blank" rel="noreferrer">Chamar no WhatsApp <ArrowIcon /></a><button className="catalog-retry" onClick={() => setCatalogAttempt((attempt) => attempt + 1)}>Tentar carregar novamente</button></div> : visibleProducts.length ? <div className="store-product-grid">{visibleProducts.map((product, index) => <article className="store-product" key={product.id}>
            <button type="button" className="store-product-image" onClick={() => setSelectedProduct(product)} aria-haspopup="dialog" aria-label={`Ver fotos e detalhes de ${product.name}`}>
              {product.imageUrl ? <img src={product.imageUrl} alt={product.name} loading={index > 3 ? 'lazy' : 'eager'} /> : <div className="product-image-fallback"><span>F</span><small>FINESSE · 925</small></div>}
              <span className={product.currentStock > 0 ? 'product-status' : 'product-status sold-out'}>{product.currentStock > 0 ? 'Disponível' : 'Esgotada'}</span>
              {(product.images?.length || 0) > 1 && <span className="product-photo-count">Ver {product.images.length} fotos</span>}<span className="product-image-arrow"><ArrowIcon /></span>
            </button>
            <div className="store-product-info"><div><span className="product-category">{product.category || 'PRATA 925'}</span><h3>{product.name}</h3></div><strong>{money(product.price)}</strong></div>
            <a className="product-cta" href={whatsappUrl(product)} target="_blank" rel="noreferrer">{product.currentStock > 0 ? 'Consultar pelo WhatsApp' : 'Consultar reposição'} <ArrowIcon /></a>
          </article>)}</div> : <div className="catalog-state">{products.length ? 'Nenhuma joia encontrada. Tente outra busca ou categoria.' : 'Em breve, novidades por aqui.'}</div>}
          {catalogError && <p className="catalog-note">As peças esgotadas continuam visíveis quando o catálogo está conectado. O estoque é atualizado somente pelo painel Finesse.</p>}
        </section>

        <section className="brand-story" id="essencia"><div className="story-image" style={{ backgroundImage: `url("${fallbackImage}")` }}><span>FINESSE · 925</span></div><div className="story-copy"><span className="store-eyebrow">NOSSA ESSÊNCIA</span><h2>Seu brilho.<br /><em>Do seu jeito.</em></h2><p>Acreditamos que uma joia não precisa de ocasião. Ela acompanha a vida real: o presente que você se dá, o detalhe que muda o dia e a lembrança que fica.</p><a href={whatsappUrl()} target="_blank" rel="noreferrer" className="story-link">Vamos encontrar a sua? <ArrowIcon /></a><div className="story-signature">Finesse <span>JOIAS EM PRATA 925</span></div></div></section>

        <section className="store-contact"><span className="store-eyebrow">UMA CONVERSA, UMA JOIA, UMA HISTÓRIA</span><h2>Estamos aqui<br />para <em>ajudar você.</em></h2><a className="store-button light" href={whatsappUrl()} target="_blank" rel="noreferrer">Fale com a Finesse <ArrowIcon /></a><span className="contact-note">Atendimento humano, pelo WhatsApp.</span></section>
      </main>

      {selectedProduct && <ProductModal product={selectedProduct} onClose={closeModal} />}

      <footer className="store-footer"><a className="footer-brand" href="#inicio">finesse<small>JOIAS · PRATA 925</small></a><span>Feita para você. Feita para durar.</span><span>© {new Date().getFullYear()} FINESSE JOIAS</span></footer>
    </div>
  )
}
