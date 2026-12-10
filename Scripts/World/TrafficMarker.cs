using UnityEngine;

/// <summary>
/// Mark traffic vehicles for collision (alternative to Tag "Traffic").
/// Add to traffic prefabs; TrafficSpawner can AddComponent on spawn.
/// </summary>
public class TrafficMarker : MonoBehaviour
{
    void Reset()
    {
        // Ensure a collider exists for physics
        if (!GetComponent<Collider>())
        {
            var box = gameObject.AddComponent<BoxCollider>();
            box.size = new Vector3(1.6f, 1.4f, 3.2f);
            box.center = new Vector3(0f, 0.7f, 0f);
        }
    }
}
