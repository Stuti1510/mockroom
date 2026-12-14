// Question bank. Every technical question carries the reference key points a
// correct answer must cover, plus known misconceptions. The grader checks the
// candidate's answer against these, so scoring is tied to verified facts rather
// than the model's general impression.

export type KeyPoint = { id: string; text: string; weight: 1 | 2 };

export type Question = {
  id: string;
  round: Round;
  topic: Topic;
  text: string;
  keyPoints: KeyPoint[];
  misconceptions: string[];
  modelAnswer: string;
};

export type Round = "technical" | "hr";
export type Topic = "DBMS" | "Operating Systems" | "Computer Networks" | "OOP" | "Behavioural";

export const TECH_TOPICS: Topic[] = ["DBMS", "Operating Systems", "Computer Networks", "OOP"];

export const QUESTIONS: Question[] = [
  // ───────────── DBMS ─────────────
  {
    id: "dbms-acid",
    round: "technical",
    topic: "DBMS",
    text: "What are the ACID properties of a database transaction?",
    keyPoints: [
      { id: "a", text: "Atomicity: a transaction is all-or-nothing; if any part fails, all its changes are rolled back", weight: 2 },
      { id: "c", text: "Consistency: a transaction moves the database from one valid state to another, preserving constraints and rules", weight: 2 },
      { id: "i", text: "Isolation: concurrent transactions do not see each other's uncommitted intermediate effects; the result matches some serial order (depending on isolation level)", weight: 2 },
      { id: "d", text: "Durability: once committed, changes survive crashes or power loss (e.g. via write-ahead logs)", weight: 2 },
      { id: "ex", text: "Gives a concrete example such as a bank transfer debiting one account and crediting another", weight: 1 },
    ],
    misconceptions: [
      "Saying consistency means all replicas have the same data (that is the CAP-theorem meaning, not ACID)",
      "Saying durability means data is backed up to another server",
      "Saying isolation means only one transaction can run at a time",
    ],
    modelAnswer:
      "ACID stands for Atomicity, Consistency, Isolation and Durability. Atomicity means a transaction is all-or-nothing: in a bank transfer, if the credit fails after the debit, the debit is rolled back. Consistency means every committed transaction leaves the database valid with respect to its constraints, such as balances never going negative if that rule exists. Isolation means concurrent transactions don't see each other's uncommitted changes, so the outcome is as if they ran in some serial order, with the exact guarantee set by the isolation level. Durability means once a transaction commits, its changes survive a crash, which databases usually ensure with a write-ahead log.",
  },
  {
    id: "dbms-normalisation",
    round: "technical",
    topic: "DBMS",
    text: "What is normalisation? Explain 1NF, 2NF and 3NF.",
    keyPoints: [
      { id: "purpose", text: "Normalisation organises tables to reduce redundancy and avoid insert, update and delete anomalies", weight: 2 },
      { id: "1nf", text: "1NF: every column holds atomic (single, indivisible) values and there are no repeating groups", weight: 2 },
      { id: "2nf", text: "2NF: in 1NF and no non-key attribute depends on only part of a composite candidate key (no partial dependency)", weight: 2 },
      { id: "3nf", text: "3NF: in 2NF and no non-key attribute depends on another non-key attribute (no transitive dependency on the key)", weight: 2 },
      { id: "tradeoff", text: "Mentions the trade-off: more joins, and that denormalisation is sometimes chosen for read performance", weight: 1 },
    ],
    misconceptions: [
      "Saying 2NF is about removing transitive dependencies (that is 3NF)",
      "Saying 1NF requires a primary key only, without mentioning atomic values",
      "Saying normalisation always improves performance",
    ],
    modelAnswer:
      "Normalisation structures tables so each fact is stored once, which removes redundancy and the insert, update and delete anomalies it causes. 1NF requires atomic values in every column and no repeating groups. 2NF requires 1NF plus no partial dependency: with a composite key, every non-key column must depend on the whole key, not part of it. 3NF requires 2NF plus no transitive dependency: non-key columns must depend only on the key, not on other non-key columns. The cost is more joins, so read-heavy systems sometimes denormalise deliberately.",
  },
  {
    id: "dbms-index",
    round: "technical",
    topic: "DBMS",
    text: "What is a database index, and when would you choose a B-tree index over a hash index?",
    keyPoints: [
      { id: "what", text: "An index is an auxiliary data structure that lets the database find rows without scanning the whole table", weight: 2 },
      { id: "btree", text: "A B-tree (B+ tree) keeps keys sorted, so it supports range queries, ORDER BY and prefix matches, with O(log n) lookups", weight: 2 },
      { id: "hash", text: "A hash index supports only equality lookups (average O(1)) and cannot serve range queries or sorting", weight: 2 },
      { id: "cost", text: "Indexes cost extra storage and slow down inserts, updates and deletes because the index must be maintained", weight: 1 },
    ],
    misconceptions: [
      "Saying hash indexes are faster for range queries",
      "Saying indexes have no cost or speed up writes",
      "Confusing a B-tree with a binary search tree",
    ],
    modelAnswer:
      "An index is a separate data structure that maps column values to row locations so lookups avoid a full table scan. A B-tree, usually a B+ tree, keeps keys sorted, giving O(log n) lookups and also supporting range queries, sorting and prefix searches. A hash index gives fast equality lookups but cannot help with ranges or ordering. So for something like 'orders between two dates' you choose a B-tree. Every index costs storage and slows writes, since inserts and updates must maintain it.",
  },
  {
    id: "dbms-joins",
    round: "technical",
    topic: "DBMS",
    text: "Explain the difference between INNER JOIN, LEFT JOIN and FULL OUTER JOIN.",
    keyPoints: [
      { id: "inner", text: "INNER JOIN returns only rows that have matching values in both tables", weight: 2 },
      { id: "left", text: "LEFT JOIN returns all rows from the left table, with matching right-table columns or NULL where there is no match", weight: 2 },
      { id: "full", text: "FULL OUTER JOIN returns all rows from both tables, filling NULLs on whichever side has no match", weight: 2 },
      { id: "ex", text: "Gives an example, e.g. customers and orders, where LEFT JOIN keeps customers with no orders", weight: 1 },
    ],
    misconceptions: [
      "Saying LEFT JOIN drops rows from the left table that have no match",
      "Saying MySQL supports FULL OUTER JOIN directly (it needs a UNION of left and right joins)",
    ],
    modelAnswer:
      "An INNER JOIN keeps only rows with a match in both tables. A LEFT JOIN keeps every row from the left table and fills the right table's columns with NULL when there's no match, so joining customers to orders with LEFT JOIN still lists customers who never ordered. A FULL OUTER JOIN keeps every row from both sides, with NULLs wherever the other side has no match.",
  },
  {
    id: "dbms-primary-foreign",
    round: "technical",
    topic: "DBMS",
    text: "What is the difference between a primary key, a unique key and a foreign key?",
    keyPoints: [
      { id: "pk", text: "A primary key uniquely identifies each row, cannot be NULL, and a table has only one primary key", weight: 2 },
      { id: "uk", text: "A unique key also enforces uniqueness, a table can have several, and it usually allows NULL values", weight: 2 },
      { id: "fk", text: "A foreign key references a candidate (usually primary) key in another table and enforces referential integrity", weight: 2 },
      { id: "cascade", text: "Mentions ON DELETE / ON UPDATE actions such as CASCADE or RESTRICT", weight: 1 },
    ],
    misconceptions: [
      "Saying a table can have multiple primary keys (it can have one, possibly composite)",
      "Saying a foreign key must be unique in the child table",
    ],
    modelAnswer:
      "A primary key uniquely identifies each row, can't be NULL, and there's only one per table, though it can span several columns. A unique key also enforces uniqueness, but a table can have several, and most databases allow NULLs in them. A foreign key is a column that references a key in another table, so the database rejects values that don't exist in the parent, which is referential integrity. You can choose what happens when the parent row changes, such as ON DELETE CASCADE.",
  },
  {
    id: "dbms-deadlock",
    round: "technical",
    topic: "DBMS",
    text: "What is a deadlock in a database, and how do database systems deal with it?",
    keyPoints: [
      { id: "def", text: "A deadlock is when two or more transactions each hold a lock the other needs, so none can proceed", weight: 2 },
      { id: "detect", text: "Detection: the DBMS builds a wait-for graph, finds a cycle, and aborts (rolls back) a victim transaction", weight: 2 },
      { id: "prevent", text: "Prevention or avoidance: e.g. acquiring locks in a consistent order, lock timeouts, or wait-die / wound-wait schemes", weight: 2 },
      { id: "retry", text: "The application should catch the deadlock error and retry the aborted transaction", weight: 1 },
    ],
    misconceptions: [
      "Confusing deadlock with starvation or a slow query",
      "Saying the database resolves deadlocks by letting both transactions commit",
    ],
    modelAnswer:
      "A deadlock happens when transactions wait on each other in a cycle: T1 holds a lock on row A and wants row B, while T2 holds B and wants A. Most databases detect this by checking the wait-for graph for a cycle and rolling back one transaction as the victim, and the application should retry it. You can reduce deadlocks by always locking resources in the same order, keeping transactions short, or using timeouts. Classic schemes like wait-die and wound-wait prevent cycles using transaction timestamps.",
  },

  // ───────────── Operating Systems ─────────────
  {
    id: "os-process-thread",
    round: "technical",
    topic: "Operating Systems",
    text: "What is the difference between a process and a thread?",
    keyPoints: [
      { id: "process", text: "A process is a program in execution with its own separate address space and resources", weight: 2 },
      { id: "thread", text: "Threads are units of execution within a process that share its address space (code, heap, open files) but each has its own stack, registers and program counter", weight: 2 },
      { id: "cost", text: "Creating and context-switching threads is cheaper than processes", weight: 1 },
      { id: "isolation", text: "Processes are isolated, so a crash in one does not corrupt another; threads share memory, so they need synchronisation and a bug can affect the whole process", weight: 2 },
    ],
    misconceptions: [
      "Saying threads have their own separate heap or address space",
      "Saying threads do not need synchronisation",
    ],
    modelAnswer:
      "A process is a running program with its own address space, file handles and other resources. A thread is a unit of execution inside a process: threads share the process's code, heap and open files, but each has its own stack, registers and program counter. Threads are cheaper to create and switch between, and sharing memory makes communication easy, but it also means you need locks to avoid race conditions, and one faulty thread can bring down the whole process. Processes are isolated from each other, which is safer but makes communication costlier.",
  },
  {
    id: "os-deadlock-conditions",
    round: "technical",
    topic: "Operating Systems",
    text: "What are the four necessary conditions for a deadlock?",
    keyPoints: [
      { id: "mutex", text: "Mutual exclusion: at least one resource can be held by only one process at a time", weight: 2 },
      { id: "hold", text: "Hold and wait: a process holds at least one resource while waiting for others", weight: 2 },
      { id: "nopre", text: "No preemption: resources cannot be forcibly taken away; they are released only voluntarily", weight: 2 },
      { id: "circ", text: "Circular wait: a cycle of processes exists where each waits for a resource held by the next", weight: 2 },
      { id: "break", text: "Notes that deadlock prevention works by breaking at least one of these conditions", weight: 1 },
    ],
    misconceptions: [
      "Listing starvation as one of the conditions",
      "Saying any one condition alone causes deadlock (all four must hold together)",
    ],
    modelAnswer:
      "These are the Coffman conditions, and all four must hold at once for a deadlock. Mutual exclusion: some resource can only be held by one process at a time. Hold and wait: a process keeps what it has while waiting for more. No preemption: the OS can't forcibly take a resource back. Circular wait: there's a cycle where each process waits on the next. Prevention works by breaking one of them, for example imposing a global order on resource requests removes circular wait.",
  },
  {
    id: "os-paging",
    round: "technical",
    topic: "Operating Systems",
    text: "What is paging, and what is a page fault?",
    keyPoints: [
      { id: "paging", text: "Paging divides a process's virtual memory into fixed-size pages and physical memory into frames of the same size", weight: 2 },
      { id: "table", text: "A page table maps virtual page numbers to physical frame numbers (with the TLB caching recent translations)", weight: 2 },
      { id: "frag", text: "Paging removes external fragmentation (though it can cause internal fragmentation in the last page)", weight: 1 },
      { id: "fault", text: "A page fault occurs when a process accesses a page not currently in physical memory; the OS loads it from disk, updates the page table and resumes the instruction", weight: 2 },
    ],
    misconceptions: [
      "Saying a page fault is always an error that crashes the program",
      "Saying paging causes external fragmentation",
    ],
    modelAnswer:
      "Paging splits virtual memory into fixed-size pages and physical memory into frames of the same size, and a page table maps each page to a frame, with the TLB caching recent translations. Because any page can go in any free frame, there's no external fragmentation, though the last page may waste some space. A page fault happens when a program touches a page that isn't in RAM. It's normal, not a crash: the OS traps, loads the page from disk into a frame, possibly evicting another, updates the page table and re-runs the instruction.",
  },
  {
    id: "os-mutex-semaphore",
    round: "technical",
    topic: "Operating Systems",
    text: "What is the difference between a mutex and a semaphore?",
    keyPoints: [
      { id: "mutex", text: "A mutex is a lock giving exclusive access to a critical section to one thread at a time", weight: 2 },
      { id: "owner", text: "A mutex has ownership: only the thread that locked it should unlock it", weight: 1 },
      { id: "sem", text: "A semaphore is an integer counter with wait (P) and signal (V) operations; a counting semaphore allows up to N concurrent holders", weight: 2 },
      { id: "signal", text: "Semaphores have no owner and can be used for signalling between threads (e.g. producer-consumer)", weight: 1 },
    ],
    misconceptions: [
      "Saying a binary semaphore and a mutex are exactly the same thing in every respect (ownership differs)",
      "Saying a semaphore can only take values 0 or 1",
    ],
    modelAnswer:
      "A mutex is a lock that lets exactly one thread into a critical section, and it has an owner: the thread that locked it unlocks it. A semaphore is a counter with wait and signal operations. A counting semaphore initialised to N lets up to N threads in at once, for example limiting a pool of N connections. Semaphores have no owner, so one thread can signal another, which is why they're used for producer-consumer coordination. A binary semaphore looks like a mutex but lacks ownership.",
  },
  {
    id: "os-scheduling",
    round: "technical",
    topic: "Operating Systems",
    text: "Compare FCFS, SJF and Round Robin CPU scheduling.",
    keyPoints: [
      { id: "fcfs", text: "FCFS runs processes in arrival order, is non-preemptive, and suffers the convoy effect when a long job blocks short ones", weight: 2 },
      { id: "sjf", text: "SJF picks the job with the shortest burst, minimising average waiting time, but needs burst estimates and can starve long jobs", weight: 2 },
      { id: "rr", text: "Round Robin gives each process a fixed time quantum in turn (preemptive), giving good response time for interactive systems", weight: 2 },
      { id: "quantum", text: "Quantum trade-off: too small means heavy context-switch overhead, too large makes it behave like FCFS", weight: 1 },
    ],
    misconceptions: [
      "Saying Round Robin minimises average waiting time (SJF does)",
      "Saying FCFS is preemptive",
    ],
    modelAnswer:
      "FCFS runs jobs in arrival order without preemption; it's simple but one long job delays everything behind it, the convoy effect. SJF runs the shortest burst next and gives the minimum average waiting time, but you have to estimate burst lengths and long jobs can starve; its preemptive form is SRTF. Round Robin gives each process a time quantum in turn and preempts when it expires, which gives good response time for interactive work. The quantum matters: too small and context switches dominate, too large and it degrades to FCFS.",
  },
  {
    id: "os-virtual-memory",
    round: "technical",
    topic: "Operating Systems",
    text: "What is virtual memory and why is it useful?",
    keyPoints: [
      { id: "def", text: "Virtual memory gives each process its own large, contiguous logical address space that the OS and MMU map to physical memory", weight: 2 },
      { id: "disk", text: "It lets programs use more memory than physically available by keeping inactive pages on disk (demand paging / swapping)", weight: 2 },
      { id: "isolation", text: "It isolates processes from each other, so one process cannot access another's memory", weight: 2 },
      { id: "thrash", text: "Mentions thrashing: when too many page faults occur, the system spends most time swapping", weight: 1 },
    ],
    misconceptions: [
      "Saying virtual memory is the same as the hard disk or swap space",
      "Saying virtual memory makes programs run faster",
    ],
    modelAnswer:
      "Virtual memory gives every process its own address space, which the MMU translates to physical memory using page tables. That gives isolation, since a process can't address another's memory, and lets programs be larger than RAM, because pages not in use can stay on disk and be loaded on demand. The cost is that if the working set doesn't fit, page faults pile up and the system thrashes, spending its time swapping rather than doing work.",
  },

  // ───────────── Computer Networks ─────────────
  {
    id: "cn-tcp-udp",
    round: "technical",
    topic: "Computer Networks",
    text: "What is the difference between TCP and UDP? When would you use each?",
    keyPoints: [
      { id: "tcp", text: "TCP is connection-oriented (three-way handshake) and gives reliable, ordered delivery with acknowledgements and retransmission", weight: 2 },
      { id: "tcpflow", text: "TCP has flow control and congestion control", weight: 1 },
      { id: "udp", text: "UDP is connectionless with no delivery, ordering or retransmission guarantees, and has lower overhead and latency", weight: 2 },
      { id: "use", text: "Use cases: TCP for web pages, file transfer, email; UDP for live video/voice, gaming, DNS queries", weight: 2 },
    ],
    misconceptions: [
      "Saying UDP is always faster in every situation or that UDP packets are encrypted",
      "Saying TCP guarantees delivery time",
      "Saying DNS only uses TCP",
    ],
    modelAnswer:
      "TCP is connection-oriented: it sets up a connection with a three-way handshake and then guarantees reliable, in-order delivery using sequence numbers, acknowledgements and retransmission, plus flow and congestion control. UDP just sends datagrams with no connection, ordering or retransmission, so it has less overhead and latency. Use TCP when every byte must arrive correctly, like web pages, file transfers and email. Use UDP when timeliness beats completeness, like voice calls, live video and games, and for short request-response protocols like DNS.",
  },
  {
    id: "cn-url",
    round: "technical",
    topic: "Computer Networks",
    text: "What happens when you type a URL into a browser and press Enter?",
    keyPoints: [
      { id: "dns", text: "DNS resolution: the browser finds the domain's IP address via its cache, the OS, and resolvers querying root, TLD and authoritative servers", weight: 2 },
      { id: "tcp", text: "A transport connection is opened to the server: a TCP three-way handshake, typically on port 443 (HTTP/3 uses QUIC over UDP instead)", weight: 2 },
      { id: "tls", text: "For HTTPS, a TLS handshake verifies the server certificate and sets up encryption keys", weight: 2 },
      { id: "http", text: "The browser sends an HTTP request and the server returns a response with status code, headers and body", weight: 2 },
      { id: "render", text: "The browser parses HTML, fetches CSS/JS/images, builds the DOM and renders the page", weight: 1 },
    ],
    misconceptions: [
      "Saying the TLS handshake happens before the TCP connection (with HTTP/1.1 and HTTP/2, TCP comes first)",
      "Saying DNS returns the web page itself",
    ],
    modelAnswer:
      "First the browser resolves the domain to an IP address with DNS, checking the browser and OS caches, then asking a resolver that walks the root, TLD and authoritative name servers. It then opens a TCP connection with a three-way handshake, usually on port 443, and for HTTPS runs a TLS handshake to verify the certificate and agree on encryption keys. It sends an HTTP GET request; the server replies with a status code, headers and the HTML. The browser parses the HTML, requests the CSS, JavaScript and images it references, builds the DOM and CSSOM, and renders the page.",
  },
  {
    id: "cn-osi",
    round: "technical",
    topic: "Computer Networks",
    text: "Name the layers of the OSI model and what each one does.",
    keyPoints: [
      { id: "phys", text: "Physical (1): transmits raw bits over the medium; Data Link (2): frames, MAC addresses, error detection on a single link", weight: 2 },
      { id: "net", text: "Network (3): logical addressing (IP) and routing between networks; Transport (4): end-to-end delivery, ports, TCP/UDP", weight: 2 },
      { id: "upper", text: "Session (5): manages sessions; Presentation (6): data format, encoding, encryption; Application (7): protocols used by apps such as HTTP, DNS, SMTP", weight: 2 },
      { id: "order", text: "Gives the layers in the correct order", weight: 1 },
    ],
    misconceptions: [
      "Placing IP at the transport layer or TCP at the network layer",
      "Saying routers work at the data link layer (routers are layer 3; switches are typically layer 2)",
    ],
    modelAnswer:
      "From bottom to top: Physical sends raw bits over cables or radio. Data Link groups bits into frames and handles MAC addressing and error detection on one link, which is where switches work. Network handles IP addressing and routing between networks, where routers work. Transport gives end-to-end delivery between processes using ports, with TCP or UDP. Session manages connections between applications, Presentation handles encoding, compression and encryption, and Application is where protocols like HTTP, DNS and SMTP live.",
  },
  {
    id: "cn-http-https",
    round: "technical",
    topic: "Computer Networks",
    text: "What is the difference between HTTP and HTTPS?",
    keyPoints: [
      { id: "plain", text: "HTTP sends data in plain text, so it can be read or modified in transit", weight: 2 },
      { id: "tls", text: "HTTPS is HTTP over TLS, which encrypts traffic and protects integrity", weight: 2 },
      { id: "cert", text: "HTTPS authenticates the server using a certificate signed by a trusted certificate authority", weight: 2 },
      { id: "ports", text: "Default ports: 80 for HTTP, 443 for HTTPS", weight: 1 },
    ],
    misconceptions: [
      "Saying HTTPS uses SSL specifically today (modern HTTPS uses TLS)",
      "Saying HTTPS hides which domain you are visiting from everyone",
    ],
    modelAnswer:
      "HTTP sends requests and responses as plain text, so anyone on the path can read or tamper with them. HTTPS is the same protocol carried over TLS: the TLS handshake verifies the server's certificate, signed by a trusted certificate authority, and sets up keys so the traffic is encrypted and integrity-protected. HTTP uses port 80 by default and HTTPS uses 443.",
  },
  {
    id: "cn-dns",
    round: "technical",
    topic: "Computer Networks",
    text: "How does DNS work?",
    keyPoints: [
      { id: "purpose", text: "DNS translates human-readable domain names into IP addresses", weight: 2 },
      { id: "hierarchy", text: "It is hierarchical: a recursive resolver queries root servers, then TLD servers (e.g. .com), then the domain's authoritative name server", weight: 2 },
      { id: "cache", text: "Answers are cached at several levels (browser, OS, resolver) for the record's TTL", weight: 2 },
      { id: "records", text: "Mentions record types such as A/AAAA (IP addresses), CNAME (alias), MX (mail)", weight: 1 },
    ],
    misconceptions: [
      "Saying a single central server stores all domain names",
      "Saying DNS only uses TCP",
    ],
    modelAnswer:
      "DNS maps names like example.com to IP addresses. Your device asks a recursive resolver, often your ISP's or a public one. If it hasn't cached the answer, it asks a root server, which points to the .com TLD servers, which point to the domain's authoritative name server, which returns the record. Results are cached in the browser, OS and resolver for the record's TTL. Common records are A and AAAA for IPv4 and IPv6 addresses, CNAME for aliases, and MX for mail servers. Queries normally go over UDP port 53, falling back to TCP for large responses.",
  },

  // ───────────── OOP ─────────────
  {
    id: "oop-pillars",
    round: "technical",
    topic: "OOP",
    text: "Explain the four pillars of object-oriented programming.",
    keyPoints: [
      { id: "enc", text: "Encapsulation: bundling data and the methods that operate on it, and restricting direct access to internal state (e.g. private fields)", weight: 2 },
      { id: "abs", text: "Abstraction: exposing only essential behaviour through an interface while hiding implementation details", weight: 2 },
      { id: "inh", text: "Inheritance: a class derives properties and behaviour from a parent class, enabling reuse and an is-a relationship", weight: 2 },
      { id: "poly", text: "Polymorphism: the same interface or method call behaves differently depending on the object (overriding at runtime, overloading at compile time)", weight: 2 },
      { id: "ex", text: "Gives a concrete example for at least one pillar", weight: 1 },
    ],
    misconceptions: [
      "Treating encapsulation and abstraction as the same thing",
      "Saying polymorphism only means method overloading",
    ],
    modelAnswer:
      "Encapsulation keeps an object's data and the methods that change it together and hides the data behind access control, so a BankAccount's balance can only change through deposit and withdraw. Abstraction exposes what an object does rather than how: you call list.sort() without knowing the algorithm. Inheritance lets a class reuse and extend another, like SavingsAccount extending Account. Polymorphism lets the same call behave differently by object type: shape.area() runs the Circle or Rectangle version at runtime through overriding, while overloading gives compile-time polymorphism.",
  },
  {
    id: "oop-overload-override",
    round: "technical",
    topic: "OOP",
    text: "What is the difference between method overloading and method overriding?",
    keyPoints: [
      { id: "over", text: "Overloading: same method name with different parameter lists in the same class, resolved at compile time", weight: 2 },
      { id: "ride", text: "Overriding: a subclass provides its own implementation of a method with the same signature as the parent, resolved at runtime (dynamic dispatch)", weight: 2 },
      { id: "return", text: "Overloading cannot be achieved by changing only the return type", weight: 1 },
      { id: "ex", text: "Gives an example of each", weight: 1 },
    ],
    misconceptions: [
      "Saying overloading is runtime polymorphism",
      "Saying you can overload by changing only the return type",
      "Saying static methods can be overridden in Java (they are hidden, not overridden)",
    ],
    modelAnswer:
      "Overloading means several methods with the same name but different parameter lists in one class, like add(int, int) and add(double, double); the compiler picks one at compile time, and changing only the return type isn't enough. Overriding means a subclass redefines a parent method with the same signature, like Dog overriding Animal's speak(); which version runs is decided at runtime from the actual object, which is dynamic dispatch.",
  },
  {
    id: "oop-interface-abstract",
    round: "technical",
    topic: "OOP",
    text: "What is the difference between an abstract class and an interface (for example in Java)?",
    keyPoints: [
      { id: "abs", text: "An abstract class can have state (fields), constructors, and both abstract and concrete methods", weight: 2 },
      { id: "intf", text: "An interface defines a contract; it cannot hold instance state, and its fields are constants (public static final)", weight: 2 },
      { id: "multi", text: "A class can implement multiple interfaces but extend only one class", weight: 2 },
      { id: "default", text: "Since Java 8, interfaces can have default and static methods", weight: 1 },
      { id: "when", text: "When to use: abstract class for shared code among closely related classes; interface for a capability that unrelated classes can share", weight: 1 },
    ],
    misconceptions: [
      "Saying interfaces cannot have any method bodies at all (outdated since Java 8)",
      "Saying an abstract class cannot have a constructor",
    ],
    modelAnswer:
      "An abstract class is a partial class: it can have fields, constructors, and a mix of abstract and implemented methods, and a class can extend only one. An interface is a contract: it has no instance state and its fields are constants, but since Java 8 it can have default and static methods, and a class can implement many interfaces. Use an abstract class when related classes share code and state, and an interface when unrelated classes share a capability, like Comparable.",
  },
  {
    id: "oop-solid-srp",
    round: "technical",
    topic: "OOP",
    text: "What does SOLID stand for? Explain any two principles in detail.",
    keyPoints: [
      { id: "names", text: "Names all five: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion", weight: 2 },
      { id: "detail1", text: "Explains one principle correctly, e.g. SRP: a class should have only one reason to change", weight: 2 },
      { id: "detail2", text: "Explains a second principle correctly, e.g. Open/Closed: open for extension, closed for modification; or Liskov: subtypes must be usable wherever the base type is expected without breaking correctness", weight: 2 },
      { id: "ex", text: "Gives a concrete code-level example", weight: 1 },
    ],
    misconceptions: [
      "Saying Dependency Inversion means the same as dependency injection (injection is one way to achieve inversion)",
      "Describing Liskov as 'child classes inherit everything from parents'",
    ],
    modelAnswer:
      "SOLID stands for Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation and Dependency Inversion. Single Responsibility says a class should have one reason to change: a ReportGenerator shouldn't also send emails. Open/Closed says you should add behaviour by extending, for example adding a new PaymentMethod class, rather than editing a big if-else in existing code. Liskov says a subclass must work anywhere its parent is expected; the classic violation is a Square subclass of Rectangle that breaks setWidth.",
  },

  // ───────────── HR / Behavioural ─────────────
  {
    id: "hr-intro",
    round: "hr",
    topic: "Behavioural",
    text: "Tell me about yourself.",
    keyPoints: [
      { id: "now", text: "States current status: course, college/year or current role", weight: 2 },
      { id: "skills", text: "Highlights relevant skills or technologies", weight: 2 },
      { id: "proof", text: "Backs this up with at least one specific project, internship or achievement and what they did in it", weight: 2 },
      { id: "goal", text: "Connects to the role they are applying for or their goals", weight: 1 },
      { id: "concise", text: "Stays focused on professional background rather than a full life story", weight: 1 },
    ],
    misconceptions: [],
    modelAnswer:
      "I'm a final-year computer science student at [college]. I enjoy building full-stack web apps and I'm most comfortable with React, Node and PostgreSQL. Recently I built a real-time quiz app where friends battle on AI-generated questions; I designed the Socket.IO game server and it's been used by about [N] students. I'm looking for an SDE role where I can keep working on products people actually use.",
  },
  {
    id: "hr-conflict",
    round: "hr",
    topic: "Behavioural",
    text: "Tell me about a time you disagreed with a teammate. How did you handle it?",
    keyPoints: [
      { id: "s", text: "Situation: describes a specific, real context (not a hypothetical)", weight: 2 },
      { id: "t", text: "Task or the disagreement: clearly states what the disagreement was about", weight: 1 },
      { id: "a", text: "Action: what they personally did, e.g. listened, used data, proposed a compromise", weight: 2 },
      { id: "r", text: "Result: concrete outcome of the disagreement", weight: 2 },
      { id: "l", text: "Reflection: what they learned or would do differently", weight: 1 },
    ],
    misconceptions: ["Blaming the teammate without showing own actions", "Answering hypothetically ('I would…') instead of describing a real event"],
    modelAnswer:
      "In our final-year project, a teammate wanted to use MongoDB and I thought PostgreSQL fit better because our data was highly relational. Instead of arguing, I suggested we each list our five main queries and try them on both. The joins were much simpler in Postgres, so the team chose it, and my teammate led the schema design. I learned to settle disagreements with evidence and to let the other person own part of the decision.",
  },
  {
    id: "hr-failure",
    round: "hr",
    topic: "Behavioural",
    text: "Tell me about a time you failed or made a mistake.",
    keyPoints: [
      { id: "s", text: "Describes a specific, real mistake they owned", weight: 2 },
      { id: "impact", text: "Explains the impact honestly", weight: 1 },
      { id: "a", text: "Explains what they did to fix or recover from it", weight: 2 },
      { id: "l", text: "States a concrete lesson and how they changed their behaviour afterwards", weight: 2 },
    ],
    misconceptions: ["Giving a disguised strength ('I work too hard')", "Blaming others for the failure"],
    modelAnswer:
      "During a hackathon I pushed a database migration straight to our shared deployment without testing it, and it wiped the demo data an hour before judging. I owned it to the team, restored from a seed script, and we presented on time. Since then I always run migrations on a local copy first and keep seed data in the repo.",
  },
  {
    id: "hr-why-hire",
    round: "hr",
    topic: "Behavioural",
    text: "Why should we hire you?",
    keyPoints: [
      { id: "match", text: "Matches their skills to the role's needs", weight: 2 },
      { id: "evidence", text: "Gives specific evidence (projects, results, numbers) rather than adjectives alone", weight: 2 },
      { id: "diff", text: "Says what makes them different from other candidates", weight: 1 },
      { id: "value", text: "Explains the value they would add to the team", weight: 1 },
    ],
    misconceptions: ["Only listing generic traits such as 'hardworking' without evidence"],
    modelAnswer:
      "You need someone who can ship features end to end. I've built and deployed five full-stack projects, including a coding duel platform with real-time matchmaking that hosted a college contest of [N] students. I'm comfortable owning a feature from the database to the UI, and I learn quickly: I picked up Socket.IO and Redis for that project in two weeks.",
  },
  {
    id: "hr-strength",
    round: "hr",
    topic: "Behavioural",
    text: "What is your greatest strength, and can you give an example of it?",
    keyPoints: [
      { id: "name", text: "Names one clear, job-relevant strength", weight: 2 },
      { id: "ex", text: "Supports it with a specific example from their experience", weight: 2 },
      { id: "result", text: "States the result or impact of that strength in the example", weight: 2 },
    ],
    misconceptions: ["Listing many strengths with no evidence"],
    modelAnswer:
      "My biggest strength is debugging methodically. In my mock interviewer project, speech recognition kept cutting off answers on some laptops. I logged every recognition event, found Chrome ends the session after silence, and added automatic restart logic. That fixed it for every tester.",
  },
];

export function questionsFor(round: Round, topic: Topic | "Mixed"): Question[] {
  return QUESTIONS.filter((q) => q.round === round && (topic === "Mixed" || q.topic === topic));
}

export function pickQuestions(round: Round, topic: Topic | "Mixed", count: number, rand: () => number = Math.random): Question[] {
  const pool = [...questionsFor(round, topic)];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function getQuestion(id: string): Question | undefined {
  return QUESTIONS.find((q) => q.id === id);
}
