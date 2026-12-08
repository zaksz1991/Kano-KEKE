using UnityEngine;

/// <summary>
/// Spawns simple board stops ahead of player along +Z (placeholder pads until you place art).
/// </summary>
public class PassengerStopSpawner : MonoBehaviour
{
    public Transform player;
    public GameObject stopPrefab; // must have PassengerStop + trigger
    public float spacing = 55f;
    public int maxActive = 5;

    float _nextZ;
    int _alive;

    void Start()
    {
        if (!player || !stopPrefab)
        {
            Debug.LogWarning("[PaxSpawner] Assign player + stopPrefab");
            enabled = false;
            return;
        }
        _nextZ = player.position.z + 30f;
        for (int i = 0; i < 3; i++) SpawnOne();
    }

    void Update()
    {
        if (!player) return;
        while (_alive < maxActive && _nextZ < player.position.z + 160f)
            SpawnOne();
    }

    void SpawnOne()
    {
        float side = Random.value > 0.5f ? 1f : -1f;
        float x = side * (8.8f + Random.Range(0f, 1.2f));
        var go = Instantiate(stopPrefab, new Vector3(x, 0f, _nextZ), Quaternion.identity);
        var stop = go.GetComponent<PassengerStop>();
        if (stop)
        {
            string[] dests = { "Kurmi Market", "Sabon Gari", "Hotoro", "Farm Centre", "Kofar Mata" };
            stop.destination = dests[Random.Range(0, dests.Length)];
            stop.passengerName = Random.value > 0.5f ? "Hajiya" : "Mallam";
            stop.fare = 200 + Random.Range(0, 5) * 50;
        }
        _nextZ += spacing + Random.Range(0f, 25f);
        _alive++;
        // crude cleanup
        Destroy(go, 120f);
    }
}
