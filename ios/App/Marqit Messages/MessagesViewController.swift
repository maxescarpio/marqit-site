import UIKit
import Messages

// Marqit iMessage extension: today's 3 calls, picked inside the chat.
// Each tap counts as a guest vote on playmarqit.com through the same
// submit_guest_predictions function the website uses.

private struct Call: Decodable {
    let id: String
    let slot: Int
    let question_text: String
    let voided: Bool
}

final class MessagesViewController: MSMessagesAppViewController {

    private let base = "https://ivapcztkasjfetntkzxy.supabase.co"
    private let key = "sb_publishable_S1DZQXDDpffETdJh2xJONQ_QSNjnunn"

    private var calls: [Call] = []
    private var picks: [String: String] = [:]
    private let scroll = UIScrollView()
    private let stack = UIStackView()
    private let status = UILabel()

    private var deviceId: String {
        let k = "mq_ext_device"
        if let v = UserDefaults.standard.string(forKey: k) { return v }
        let v = UUID().uuidString.lowercased()
        UserDefaults.standard.set(v, forKey: k)
        return v
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        scroll.translatesAutoresizingMaskIntoConstraints = false
        stack.axis = .vertical
        stack.spacing = 14
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scroll)
        scroll.addSubview(stack)
        NSLayoutConstraint.activate([
            scroll.topAnchor.constraint(equalTo: view.topAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            stack.topAnchor.constraint(equalTo: scroll.topAnchor, constant: 16),
            stack.bottomAnchor.constraint(equalTo: scroll.bottomAnchor, constant: -16),
            stack.leadingAnchor.constraint(equalTo: scroll.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(equalTo: scroll.trailingAnchor, constant: -16),
            stack.widthAnchor.constraint(equalTo: scroll.widthAnchor, constant: -32)
        ])
        status.font = .preferredFont(forTextStyle: .footnote)
        status.textColor = .secondaryLabel
        status.numberOfLines = 0
        load()
    }

    override func willBecomeActive(with conversation: MSConversation) {
        super.willBecomeActive(with: conversation)
        if presentationStyle == .compact { requestPresentationStyle(.expanded) }
    }

    // MARK: data

    private func today() -> String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "America/New_York")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }

    private func request(_ path: String, method: String = "GET", body: Data? = nil) -> URLRequest {
        var r = URLRequest(url: URL(string: base + path)!)
        r.httpMethod = method
        r.setValue(key, forHTTPHeaderField: "apikey")
        r.setValue("Bearer " + key, forHTTPHeaderField: "Authorization")
        if let body = body {
            r.httpBody = body
            r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }
        return r
    }

    private func load() {
        status.text = "Loading today's calls…"
        render()
        let path = "/rest/v1/daily_questions?select=id,slot,question_text,voided&question_date=eq.\(today())&order=slot.asc"
        URLSession.shared.dataTask(with: request(path)) { [weak self] data, _, _ in
            let list = (try? JSONDecoder().decode([Call].self, from: data ?? Data()))?.filter { !$0.voided } ?? []
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.calls = Array(list.prefix(3))
                self.status.text = self.calls.count < 3 ? "Today's calls aren't ready yet. Check back soon." : nil
                self.render()
            }
        }.resume()
    }

    private func vote(_ call: Call, _ choice: String) {
        picks[call.id] = choice
        render()
        let payload: [String: Any] = [
            "p_device_id": deviceId,
            "p_answers": [["question_id": call.id, "choice": choice]]
        ]
        let body = try? JSONSerialization.data(withJSONObject: payload)
        URLSession.shared.dataTask(with: request("/rest/v1/rpc/submit_guest_predictions", method: "POST", body: body)) { [weak self] _, resp, _ in
            let ok = ((resp as? HTTPURLResponse)?.statusCode ?? 500) < 300
            DispatchQueue.main.async {
                guard let self = self, !ok else { return }
                self.picks[call.id] = nil
                self.status.text = "That call has locked. Try tomorrow's."
                self.render()
            }
        }.resume()
    }

    // MARK: ui

    private func render() {
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        let title = UILabel()
        title.text = "Today's 3 calls"
        title.font = .preferredFont(forTextStyle: .title2)
        stack.addArrangedSubview(title)
        for c in calls { stack.addArrangedSubview(card(c)) }
        if !calls.isEmpty {
            let n = picks.count
            let done = UILabel()
            done.font = .preferredFont(forTextStyle: .subheadline)
            done.textColor = .secondaryLabel
            done.numberOfLines = 0
            done.text = n == calls.count
                ? "All three are in. Sign up free at playmarqit.com to keep your streak."
                : "\(n) of \(calls.count) picked. Free, no sign-up."
            stack.addArrangedSubview(done)
            let send = UIButton(type: .system)
            send.setTitle("Send to this chat", for: .normal)
            send.addTarget(self, action: #selector(sendCard), for: .touchUpInside)
            stack.addArrangedSubview(send)
        }
        stack.addArrangedSubview(status)
    }

    private func card(_ c: Call) -> UIView {
        let box = UIStackView()
        box.axis = .vertical
        box.spacing = 8
        let q = UILabel()
        q.text = c.question_text
        q.numberOfLines = 0
        q.font = .preferredFont(forTextStyle: .headline)
        box.addArrangedSubview(q)
        let row = UIStackView()
        row.axis = .horizontal
        row.spacing = 10
        row.distribution = .fillEqually
        for (label, value) in [("Yes", "yes"), ("No", "no")] {
            let b = UIButton(type: .system)
            b.setTitle(label, for: .normal)
            b.layer.cornerRadius = 10
            b.heightAnchor.constraint(equalToConstant: 46).isActive = true
            let chosen = picks[c.id] == value
            b.backgroundColor = chosen ? (value == "yes" ? .systemGreen : .systemRed) : .secondarySystemFill
            b.setTitleColor(chosen ? .white : .label, for: .normal)
            b.addAction(UIAction { [weak self] _ in self?.vote(c, value) }, for: .touchUpInside)
            row.addArrangedSubview(b)
        }
        box.addArrangedSubview(row)
        return box
    }

    @objc private func sendCard() {
        let layout = MSMessageTemplateLayout()
        layout.caption = "Today's 3 calls on Marqit"
        layout.subcaption = "Tap to pick. Free, no sign-up."
        let msg = MSMessage()
        msg.layout = layout
        msg.url = URL(string: "https://playmarqit.com/daily/today")
        activeConversation?.insert(msg) { _ in }
        requestPresentationStyle(.compact)
    }
}
