type FooterProps = {
  pageLabel?: string;
};

export default function Footer({ pageLabel = 'Dashboard' }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer">
      <span>© {year} buildnexdev chitcare</span>
      <strong>
        {pageLabel} · Internal LAN
      </strong>
    </footer>
  );
}
